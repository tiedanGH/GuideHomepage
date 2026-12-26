/*
 * 读取 apps.json 并生成应用列表，完成后 core.js 和 search.js 再初始化。
 *
 * apps.json 按分类分组，每个分类有 title（标题）、class（main.css 中的标题颜色）和 apps。
 * apps 一行一个应用，字段如下：
 *   name     应用名称
 *   author   作者，页面会自动加上 by
 *   url      链接
 *   star     true 表示星标
 *   note     右上角标签，如“仅 APP 可用”
 *   expires  分享链接的到期日，即创建日期加一年，当天起自动显示“已过期”
 *   hidden   true 表示暂不显示
 *   remark   维护备注，不在页面显示，分类也可以写
 */
window.appsReady = (async () => {
    // 数据和本脚本共用版本号，更新 index.html 中 apps.js 的 ?v= 会同时刷新两者
    const version = new URL(document.currentScript.src).searchParams.get('v');

    const appList = document.getElementById('appList');

    // 到期日按北京时间计算
    const today = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);

    function createElement(tag, className, ...children) {
        const element = document.createElement(tag);
        element.className = className;
        element.append(...children);
        return element;
    }

    function createApp(app) {
        const link = document.createElement('a');
        link.href = app.url;

        if (app.star) link.append(createElement('div', 'star'));
        link.append(app.name);
        if (app.author) link.append(createElement('small', 'author', `by ${app.author}`));

        if (app.expires && app.expires <= today) {
            link.append(createElement('small', 'note expired', '已过期'));
        } else if (app.note) {
            link.append(createElement('small', 'note', app.note));
        }
        return link;
    }

    function createCategory(category) {
        const apps = category.apps.filter(app => !app.hidden);
        return createElement('div', 'category',
            createElement('h2', `category-title ${category.class}`, category.title),
            createElement('div', 'button-grid', ...apps.map(createApp))
        );
    }

    try {
        // no-cache：每次向服务器确认有无更新，漏改版本号时也不会显示旧数据
        const response = await fetch(`apps.json?v=${version}`, {cache: 'no-cache'});
        if (!response.ok) throw new Error(`apps.json: HTTP ${response.status}`);

        const categories = await response.json();
        appList.append(...categories.map(createCategory));
    } catch (error) {
        const retry = createElement('button', 'retry', '重新加载');
        retry.addEventListener('click', () => location.reload());

        const message = location.protocol === 'file:' ?
            '直接打开本地文件无法读取应用数据，请使用 IDE 预览' : '应用列表加载失败，请检查网络后重试';
        appList.append(createElement('div', 'load-error', message, retry));
        throw error;
    } finally {
        appList.classList.remove('loading');
    }
})();
