/* ===== 2025 jzj循环赛 · 存档快照渲染 =====
 * 纯前端，无网络请求：所有数据来自 data/snapshot.js (window.SNAPSHOT)。
 */
(function () {
    "use strict";

    var DATA = window.SNAPSHOT;
    if (!DATA) {
        document.body.insertAdjacentHTML(
            "afterbegin",
            '<div class="alert alert-danger m-3">缺少 data/snapshot.js，请先运行 python build_snapshot.py 生成数据。</div>'
        );
        return;
    }

    // ---------- 地图常量（与原版一致） ----------
    var totalCells = 2 * 18; // 36 格
    var colors = ["#FF6B6B", "#4D96FF", "#6BCB77", "#FFD93D"]; // 红、蓝、绿、黄
    var innerCellSize = 22;
    var innerRadius = 135;
    var outerRadius = 160;
    var layerGap = 12;
    var svgNS = "http://www.w3.org/2000/svg";

    var COLOR_HEX = { "红": "#FF6B6B", "蓝": "#4D96FF", "绿": "#6BCB77", "黄": "#FFD93D" };
    var COLOR_ORDER = ["红", "蓝", "绿", "黄"];

    function esc(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function hex(colorName) {
        return COLOR_HEX[colorName] || "#CCCCCC";
    }

    // ---------- 地图 ----------
    function drawMap() {
        var host = document.getElementById("ring-map");
        if (!host) return null;

        var svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("width", "100%");
        svg.setAttribute("viewBox", "0 0 420 420");

        // 内环：格子 + 编号 + 游戏名
        for (var i = 0; i < totalCells; i++) {
            var angle = (i * 360 / totalCells) * Math.PI / 180;
            var x = 210 + innerRadius * Math.cos(angle);
            var y = 210 + innerRadius * Math.sin(angle);

            var rect = document.createElementNS(svgNS, "rect");
            rect.setAttribute("x", x - innerCellSize / 2);
            rect.setAttribute("y", y - innerCellSize / 2);
            rect.setAttribute("width", innerCellSize);
            rect.setAttribute("height", innerCellSize);
            rect.setAttribute("fill", colors[i % 4]);
            rect.setAttribute("stroke", "#ffffff");
            rect.setAttribute("stroke-width", "0.5");
            rect.setAttribute("transform", "rotate(" + (i * 10) + ", " + x + ", " + y + ")");
            svg.appendChild(rect);

            var text = document.createElementNS(svgNS, "text");
            text.setAttribute("x", x);
            text.setAttribute("y", y + 5);
            text.setAttribute("text-anchor", "middle");
            text.setAttribute("font-size", "5");
            text.setAttribute("fill", "#1a1a1a");

            var t1 = document.createElementNS(svgNS, "tspan");
            t1.textContent = (i + 1) + ".";
            text.appendChild(t1);

            var t2 = document.createElementNS(svgNS, "tspan");
            t2.setAttribute("dx", "0");
            t2.setAttribute("font-size", "5");
            t2.textContent = DATA.gameNames[i] || "";
            text.appendChild(t2);

            var cellTitle = document.createElementNS(svgNS, "title");
            cellTitle.textContent = "第" + (i + 1) + "格：" + (DATA.gameNames[i] || "") +
                "（" + COLOR_ORDER[i % 4] + "区）";
            text.appendChild(cellTitle);

            svg.appendChild(text);
        }

        // 中心装饰箭头
        var arrow = document.createElementNS(svgNS, "image");
        arrow.setAttribute("href", "assets/arrow-clockwise.png");
        arrow.setAttribute("x", "20%");
        arrow.setAttribute("y", "20%");
        arrow.setAttribute("width", "220");
        arrow.setAttribute("height", "220");
        arrow.setAttribute("transform", "translate(15,15)");
        svg.appendChild(arrow);

        host.appendChild(svg);
        return svg;
    }

    function renderMarkers(svg, players) {
        if (!svg) return;
        svg.querySelectorAll("[data-player-id]").forEach(function (el) { el.remove(); });

        players.forEach(function (player) {
            var angle = (player.position * 360 / totalCells) * Math.PI / 180;
            var sameCell = players.filter(function (p) { return p.position === player.position; });
            var indexInCell = sameCell.findIndex(function (p) { return p.id === player.id; });
            var radius = outerRadius + Math.max(indexInCell, 0) * layerGap;
            var x = 210 + radius * Math.cos(angle);
            var y = 210 + radius * Math.sin(angle);

            var group = document.createElementNS(svgNS, "g");
            group.setAttribute("data-player-id", player.id);
            group.setAttribute("class", "player-marker");
            group.setAttribute("transform", "translate(" + x + "," + y + ")");

            var circle = document.createElementNS(svgNS, "circle");
            circle.setAttribute("r", "5.5");
            circle.setAttribute("fill", "#ffffff");
            circle.setAttribute("fill-opacity", "0.75");
            circle.setAttribute("stroke", hex(player.color));
            circle.setAttribute("stroke-width", "1.5");

            var label = document.createElementNS(svgNS, "text");
            label.setAttribute("text-anchor", "middle");
            label.setAttribute("dy", "2.5");
            label.setAttribute("font-size", "7");
            label.textContent = player.id;

            var title = document.createElementNS(svgNS, "title");
            title.textContent = "第" + player.rank + "名 " + player.name +
                "｜行程 " + player.progress +
                "｜位置 " + (player.position + 1) + "（" + player.cellGame + "）";

            group.appendChild(circle);
            group.appendChild(label);
            group.appendChild(title);
            svg.appendChild(group);
        });
    }

    // ---------- 排行榜 ----------
    function renderRanking(players) {
        var tbody = document.getElementById("rank-table");
        if (!tbody) return;
        tbody.innerHTML = "";

        var medals = { 1: "🥇", 2: "🥈", 3: "🥉" };

        players.forEach(function (player) {
            var row = document.createElement("tr");
            if (player.rank === 1) row.className = "top-1";
            row.innerHTML =
                '<td><span class="rank-medal">' + (medals[player.rank] || player.rank) + "</span></td>" +
                "<td>" + esc(player.name) + "</td>" +
                "<td>" + esc(player.progress) + "</td>" +
                "<td>" + esc(player.position + 1) + "</td>";
            tbody.appendChild(row);
        });
    }

    // ---------- 约战存档 ----------
    var currentRound = "4";

    function resultView(result) {
        var text = result || "待定";
        var cls = "text-pending";
        if (result === "玩家1胜" || result === "玩家2胜" || result === "胜") {
            cls = "text-success fw-bold";
        } else if (result === "平局" || result === "平") {
            cls = "text-warning";
            text = "平";
        } else if (result === "双超时") {
            cls = "text-secondary";
        } else if (result === "负") {
            cls = "text-danger";
        } else if (result === "异常") {
            cls = "text-danger fw-bold";
        }
        return { text: text, cls: cls };
    }

    function statusBadge(submitted) {
        var text = submitted || "未提交";
        var cls = "pending";
        if (text === "超时") {
            cls = "timeout";
        } else if (text !== "未提交") {
            cls = "submitted";
        }
        return '<span class="submit-status ' + cls + '">' + esc(text) + "</span>";
    }

    function groupHeaderRow(text, backgroundColor) {
        var row = document.createElement("tr");
        row.className = "duel-group-header";
        row.innerHTML = '<td colspan="7" style="background-color:' + backgroundColor + '30">' + esc(text) + "</td>";
        return row;
    }

    function roundHeaderRow(round) {
        var row = document.createElement("tr");
        row.className = "duel-round-header";
        row.innerHTML = '<td colspan="7">第' + round + "回合</td>";
        return row;
    }

    function pairsFor(roundKey) {
        if (roundKey === "all") {
            return Object.keys(DATA.duelPairsByRound)
                .sort(function (a, b) { return Number(a) - Number(b); })
                .reduce(function (acc, key) {
                    return acc.concat(DATA.duelPairsByRound[key]);
                }, []);
        }
        return DATA.duelPairsByRound[roundKey] || [];
    }

    function renderDuels(roundKey) {
        var tbody = document.getElementById("duel-list");
        var summary = document.getElementById("round-summary");
        if (!tbody) return;

        tbody.innerHTML = "";

        var pairs = pairsFor(roundKey);
        var currentGroupKey = null;
        var pendingGroup = [];
        var currentRoundNo = null;

        function flushGroup() {
            if (!pendingGroup.length) return;
            var first = pendingGroup[0];
            tbody.appendChild(
                groupHeaderRow(
                    "【第" + first.step + "步】" + first.color + "色区域（" + pendingGroup.length + "行）",
                    hex(first.color)
                )
            );
            pendingGroup.forEach(function (pair) {
                var result = resultView(pair.result);
                var row = document.createElement("tr");
                row.innerHTML =
                    "<td>" + esc(pair.player1_name) + "</td>" +
                    "<td>" + (pair.player2_name
                        ? esc(pair.player2_name)
                        : '<span class="text-muted">（轮空）</span>') + "</td>" +
                    "<td>" + esc(pair.game1_name || "-") + "</td>" +
                    "<td>" + esc(pair.game2_name || "-") + "</td>" +
                    '<td class="' + result.cls + '">' + esc(result.text) + "</td>" +
                    "<td>" + statusBadge(pair.player1_submitted_result) + "</td>" +
                    "<td>" + statusBadge(pair.player2_submitted_result) + "</td>";
                tbody.appendChild(row);
            });
            pendingGroup = [];
        }

        pairs.forEach(function (pair) {
            var groupKey = pair.round + "-" + pair.step + "-" + pair.color;
            if (pair.round !== currentRoundNo) {
                flushGroup();
                currentGroupKey = null;
                currentRoundNo = pair.round;
                if (roundKey === "all") {
                    tbody.appendChild(roundHeaderRow(pair.round));
                }
            }
            if (groupKey !== currentGroupKey) {
                flushGroup();
                currentGroupKey = groupKey;
            }
            pendingGroup.push(pair);
        });
        flushGroup();

        if (!pairs.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">该回合暂无记录</td></tr>';
        }

        if (summary) {
            var byeCount = pairs.filter(function (p) { return p.is_bye; }).length;
            summary.textContent = "共 " + pairs.length + " 条记录，其中轮空 " + byeCount + " 场";
        }
    }

    function setActiveTab(roundKey) {
        var tabs = document.querySelectorAll("#round-tabs [data-round]");
        tabs.forEach(function (btn) {
            var active = btn.getAttribute("data-round") === roundKey;
            btn.classList.toggle("btn-primary", active);
            btn.classList.toggle("btn-outline-primary", !active);
            btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
    }

    function bindRoundTabs() {
        var tabs = document.getElementById("round-tabs");
        if (!tabs) return;
        tabs.addEventListener("click", function (event) {
            var btn = event.target.closest("[data-round]");
            if (!btn) return;
            currentRound = btn.getAttribute("data-round");
            setActiveTab(currentRound);
            renderDuels(currentRound);
        });
    }

    // ---------- 页脚计数动画 ----------
    function animateCount(elementId, target, delay) {
        var el = document.getElementById(elementId);
        if (!el || !isFinite(target)) return;
        var start = null;

        function step(timestamp) {
            if (start === null) start = timestamp;
            var progress = Math.min((timestamp - start) / 1200, 1);
            el.textContent = Math.round(target * progress).toLocaleString();
            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }
        setTimeout(function () { requestAnimationFrame(step); }, delay || 0);
    }

    // ---------- 启动 ----------
    function boot() {
        var meta = DATA.meta;
        var players = DATA.players.slice().sort(function (a, b) {
            return a.rank - b.rank;
        });

        var dateEl = document.getElementById("archive-date");
        if (dateEl) dateEl.textContent = meta.endedAt || "未知";

        var playerCountEl = document.getElementById("archive-players");
        if (playerCountEl) playerCountEl.textContent = meta.playerCount;

        var duelCountEl = document.getElementById("archive-duels");
        if (duelCountEl) duelCountEl.textContent = meta.duelCount;

        var pageViewsEl = document.getElementById("page-views");
        var visitorsEl = document.getElementById("unique-visitors");
        if (pageViewsEl) pageViewsEl.textContent = meta.pageViews.toLocaleString();
        if (visitorsEl) visitorsEl.textContent = meta.uniqueVisitors.toLocaleString();

        var svg = drawMap();
        renderMarkers(svg, players);
        renderRanking(players);

        bindRoundTabs();
        setActiveTab(currentRound);
        renderDuels(currentRound);

        animateCount("page-views", meta.pageViews, 0);
        animateCount("unique-visitors", meta.uniqueVisitors, 400);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
