(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = String(text);
    return node;
  };
  const button = (label, fn, cls = 'btn', title = '') => {
    const btn = el('button', cls, label);
    btn.type = 'button';
    if (title) btn.title = title;
    btn.addEventListener('click', fn);
    return btn;
  };
  const option = (label, value) => new Option(label, value);
  const value = (v) => String(v ?? '');
  const norm = (text) =>
    value(text)
      .replace(/[（(].*[)）]/g, '')
      .trim();
  const seed = window.QDS_DATA || {};
  const auth = window.QDS_AUTH;
  const can = (action) =>
    auth?.can(action) ??
    (action === 'view' || action === 'export' || action.startsWith('menu:'));
  const menuVisible = (k) => can('menu:' + k);
  const workspace = $('#workspace'),
    dialog = $('#dialog');
  const routes = {
    home: '首页',
    demoUsers: '用户管理',
    demoRoles: '角色管理',
    demoMenus: '菜单管理',
    quality: '质量反馈',
    audit: '审核问题反馈',
    qualityBoard: '质量反馈数据看板',
    auditBoard: '审核反馈数据看板',
    summary: '审核问题总数据表',
    lessons: '经验库',
  };
  const iconPaths = {
    home: 'M3 10.5 12 3l9 7.5 M5.5 9v11h4.3v-6h4.4v6h4.3V9',
    permission: 'M12 3l8 3v5c0 4.7-3.2 8.4-8 10-4.8-1.6-8-5.3-8-10V6z M9 12l2 2 4-4',
    quality: 'M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-8L6 21v-3.5H5A1.5 1.5 0 0 1 3.5 16V6A1.5 1.5 0 0 1 5 4.5z M7.5 9h9 M7.5 13h5.5',
    audit: 'M9 5H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 18 5h-3 M9 3h6v4H9z M8.5 13l2.3 2.3 4.7-4.6',
    qualityBoard: 'M4 3.5v16.7h16.5 M8.5 15.5v-4 M13 15.5V6.8 M17.5 15.5v-6.2',
    auditBoard: 'M3.5 5h17v13h-17z M8 21h8 M12 18v3 M6.5 14l3-3.5 2.8 1.7 4.3-4.3',
    summary: 'M4 4.5h16v15H4z M4 9.5h16 M4 14.5h16 M10 9.5v10',
    lessongroup: 'M12 6.3C9.5 4.2 6.2 4.1 3 4.8v13.7c3.2-.7 6.5-.6 9 1.5 2.5-2.1 5.8-2.2 9-1.5V4.8c-3.2-.7-6.5-.6-9 1.5z M12 6.4v13',
    document: 'M6 3.5h8l4.5 4.8V21H6z M14 3.5v5h4.5 M9.2 13h6 M9.2 16.5h6',
    caret: 'm7 10 5 5 5-5',
    panelClose: 'M3.5 4.5h17v15h-17z M9 4.5v15 M16.5 9l-3 3 3 3',
    panelOpen: 'M3.5 4.5h17v15h-17z M9 4.5v15 M13.5 9l3 3-3 3',
    fullscreen: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
    restore: 'M9 4v5H4 M20 9h-5V4 M15 20v-5h5 M4 15h5v5',
    download: 'M12 3v12 M7.5 10.5l4.5 4.5 4.5-4.5 M4 16v4h16v-4',
    columns: 'M4 5h16v14H4z M9.4 5v14 M14.7 5v14',
    plus: 'M12 5v14 M5 12h14',
    filter: 'M3.5 5h17l-6.7 7.2v5.5l-3.6 2.3v-7.8z',
  };
  function glyph(name, cls = 'ui-glyph') {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    for (const [attribute, val] of Object.entries({
      class: cls, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      'aria-hidden': 'true', focusable: 'false',
    })) svg.setAttribute(attribute, val);
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', iconPaths[name] || iconPaths.document);
    svg.append(path);
    return svg;
  }
  function iconButton(name, text, fn, cls = 'btn') {
    const b = button(text, fn, cls);
    b.prepend(glyph(name));
    return b;
  }
  const tables = {},
    views = {},
    groupsOpen = new Set(),
    local = {};
  for (const [key, data] of Object.entries(seed)) {
    if (!Array.isArray(data?.fields) || !Array.isArray(data?.rows)) continue;
    const indices = data.fields
      .map((s, i) =>
        value(s).trim() && !['操作', '选择'].includes(s) ? i : -1,
      )
      .filter((i) => i >= 0);
    const fields = indices.map((i) => value(data.fields[i]).trim());
    const attachments = Object.entries(data.attachmentRows || {})
      .filter(
        ([name, positions]) =>
          fields.includes(name) &&
          name.includes('附件') &&
          Array.isArray(positions),
      )
      .map(([name, positions]) => [fields.indexOf(name), new Set(positions)]);
    const mainFields = {
      quality: ['问题编码', 'LOOP', '提报人', '提报时间'],
      audit: ['问题编码', '模块', '异常描述', '审核时间'],
      lessonQuality: ['问题编码', 'LOOP', '加入人', '加入时间', '异常描述'],
      lessonAudit: ['问题编码', '模块', '加入人', '加入时间', '异常描述'],
      lessonQualityNew: [
        '问题编码',
        '产品类型',
        '问题点描述',
        '创建人',
        '创建时间',
      ],
      lessonRD: ['问题编码', '产品类型', '问题点描述', '创建人', '创建时间'],
    };
    const mainNames = mainFields[key] || [];
    const markers = mainNames
      .map((f) => fields.indexOf(f))
      .filter((i) => i >= 0);
    const groups = [];
    data.rows.forEach((original, physicalIndex) => {
      const row = indices.map((i) => value(original[i]));
      for (const [column, positions] of attachments) {
        if (!row[column] && positions.has(physicalIndex))
          row[column] = '有附件';
      }
      if (!groups.length || !markers.length || markers.some((i) => row[i])) {
        groups.push({ id: key + '-' + groups.length, rows: [row] });
      } else groups.at(-1).rows.push(row);
    });
    tables[key] = { fields, groups };
  }
  const issueKeys = ['quality', 'audit'];
  const lessonLabels = {
    lessonQuality: '质量反馈',
    lessonAudit: '审核反馈',
    lessonQualityNew: '品质新增反馈',
    lessonRD: '研发反馈',
  };
  if (!Object.keys(lessonLabels).some((k) => tables[k])) {
    tables.lessons ||= {
      fields: [
        '问题编码',
        '来源',
        '异常描述',
        '原因分析',
        '改善对策',
        '责任人',
      ],
      groups: [],
    };
  }
  const dataKeys = Object.keys(tables);
  const signature = dataKeys
    .map((k) =>
      [
        k,
        tables[k].fields.join('/'),
        tables[k].groups.length,
        tables[k].groups[0]?.rows[0]?.[0],
      ].join(':'),
    )
    .join('|');
  let hash = 2166136261;
  for (const char of signature)
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const storeKey = window.QDS_SOURCE?.editsKey || ('qds.sim.v2.' + (hash >>> 0));
  const editStore = () => window.QDS_SOURCE?.kind === 'original' ? sessionStorage : localStorage;
  try {
    Object.assign(local, JSON.parse(editStore().getItem(storeKey) || '{}'));
  } catch {}
  function commit(key, ids, updates) {
    const next = { ...(local[key] || {}) };
    ids.forEach((id, i) => {
      next[id] = updates[i];
    });
    local[key] = next;
    try {
      editStore().setItem(storeKey, JSON.stringify(local));
      return true;
    } catch {
      notify('浏览器存储空间不足或被禁用，本次修改仅在当前页面保留');
      return false;
    }
  }
  function records(key) {
    if (!tables[key]) return [];
    const base = tables[key].groups,
      changes = local[key] || {};
    const result = base
      .map((g) =>
        Object.hasOwn(changes, g.id)
          ? changes[g.id]
            ? { id: g.id, rows: changes[g.id] }
            : null
          : g,
      )
      .filter(Boolean);
    for (const [id, rows] of Object.entries(changes))
      if (id.startsWith('local-') && rows) result.unshift({ id, rows });
    return result;
  }
  const uid = () =>
    'local-' +
    (globalThis.crypto?.randomUUID?.() ||
      Date.now().toString(36) + Math.random().toString(36).slice(2));
  function notify(message) {
    const n = $('#toast');
    n.textContent = message;
    n.hidden = false;
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => {
      n.hidden = true;
    }, 3200);
  }
  const stateFor = (k) =>
    (views[k] ||= {
      page: 1,
      size: k === 'summary' ? 50 : 10,
      conditions: [
        ['', ''],
        ['', ''],
        ['', ''],
      ],
      draft: [
        ['', ''],
        ['', ''],
        ['', ''],
      ],
      selected: new Set(),
      hidden: new Set(),
    });
  let key = 'quality';
  function go(k) {
    if (key === k && !location.hash) {
      recordLink(k);
      return;
    }
    const hash = '#/' + k;
    if (location.hash !== hash) location.hash = hash;
  }
  const addedKeys = () => dataKeys.filter((k) => !routes[k]);
  const titleFor = (k) =>
    routes[k] || seed[k]?.title || seed[k]?.label || seed[k]?.name || k;
  const enableTitle = (k, t) => {
    if (tables[k]) routes[k] = t;
  };
  enableTitle('roles', '角色管理');
  enableTitle('users', '用户管理');
  for (const [k, label] of Object.entries(lessonLabels)) enableTitle(k, label);
  const isAuth = (k) => ['demoUsers', 'demoRoles', 'demoMenus'].includes(k);
  const isLesson = (k) => /lesson|经验|教训/i.test(k + ' ' + titleFor(k));
  const smallScreen = matchMedia('(max-width: 700px)');
  let desktopExpanded = true;
  let mobileExpanded = false;
  const menuExpanded = () => smallScreen.matches ? mobileExpanded : desktopExpanded;
  function updateSidebar() {
    const expanded = menuExpanded();
    const shell = $('#shell'), toggle = $('#collapse');
    shell.classList.toggle('collapsed', !expanded);
    shell.classList.toggle('drawer-open', smallScreen.matches && expanded);
    const action = expanded ? '收起侧栏' : '展开侧栏';
    toggle.title = action;
    toggle.setAttribute('aria-label', action);
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.replaceChildren(glyph(expanded ? 'panelClose' : 'panelOpen'));
    $('#nav-scrim').hidden = !(smallScreen.matches && expanded);
    $('#navigation').closest('aside').inert = smallScreen.matches && !expanded;
    for (const g of document.querySelectorAll('.nav-group')) {
      g.setAttribute('aria-expanded', String(expanded && groupsOpen.has(g.dataset.route)));
    }
  }
  function setSidebar(expanded) {
    if (smallScreen.matches) mobileExpanded = expanded;
    else desktopExpanded = expanded;
    updateSidebar();
  }
  function navItem(k, text, cls = '', fn = () => {
    if (smallScreen.matches) setSidebar(false);
    go(k);
  }) {
    const b = button(
      '',
      fn,
      'nav-item ' + cls + (key === k ? ' active' : ''),
      text,
    );
    b.setAttribute('aria-label', text);
    b.dataset.route = k;
    if (key === k) b.setAttribute('aria-current', 'page');
    if (cls !== 'nav-child') b.append(glyph(k, 'nav-icon'));
    b.append(el('span', 'nav-label', text));
    return b;
  }
  function navigation() {
    const n = $('#navigation');
    n.replaceChildren();
    n.append(navItem('home', '首页'));
    function group(k, label, children) {
      const g = navItem(
        k,
        label,
        'nav-group',
        () => {
          if (!menuExpanded()) {
            setSidebar(true);
            groupsOpen.add(k);
          } else if (groupsOpen.has(k)) groupsOpen.delete(k);
          else groupsOpen.add(k);
          navigation();
          n.querySelector('[data-route="' + k + '"]').focus({preventScroll: true});
        },
      );
      if (children.includes(key)) g.classList.add('group-current');
      const subtree = el('div', 'nav-children');
      subtree.id = 'menu-' + k;
      subtree.hidden = !groupsOpen.has(k);
      g.setAttribute('aria-controls', subtree.id);
      g.setAttribute('aria-expanded', String(menuExpanded() && groupsOpen.has(k)));
      g.append(glyph('caret', 'nav-caret'));
      children.forEach((child) => subtree.append(navItem(child, titleFor(child), 'nav-child')));
      n.append(g, subtree);
    }
    if (auth)
      group('permission', '权限管理', ['demoUsers', 'demoRoles', 'demoMenus']);
    for (const k of [
      'quality',
      'audit',
      'qualityBoard',
      'auditBoard',
      'summary',
    ].filter(menuVisible))
      n.append(navItem(k, titleFor(k)));
    const lessonKeys = [
      ...Object.keys(lessonLabels).filter((k) => tables[k]),
      ...dataKeys.filter((k) => isLesson(k) && !Object.hasOwn(lessonLabels, k)),
    ].filter(menuVisible);
    if (lessonKeys.length) group('lessongroup', '经验库', lessonKeys);
    for (const k of addedKeys().filter(
      (k) => !isAuth(k) && !isLesson(k) && menuVisible(k),
    ))
      n.append(navItem(k, titleFor(k)));
  }
  function openDialog(title, body, actions = [], large = false) {
    if (dialog.open) dialog.close();
    dialog.classList.toggle('large', large);
    const head = el('div', 'dialog-head'),
      h = el('h2', '', title);
    h.id = 'dialog-title';
    head.append(
      h,
      button('×', () => dialog.close(), 'icon-button', '关闭'),
    );
    const content = el('div', 'dialog-body');
    content.append(body);
    const foot = el('div', 'dialog-foot');
    foot.append(
      ...(actions.length ? actions : [button('关闭', () => dialog.close())]),
    );
    dialog.replaceChildren(head, content, foot);
    dialog.showModal();
  }
  function filters(panel, fields, s) {
    const form = el('form', 'filters');
    form.setAttribute('aria-label', '筛选条件');
    const caption = el('span', 'filter-caption', '筛选条件');
    caption.prepend(glyph('filter'));
    form.append(caption);
    s.draft.forEach(([column, choice], i) => {
      const unit = el('div', 'filter-unit'),
        sel = el('select');
      sel.setAttribute('aria-label', '筛选字段 ' + (i + 1));
      sel.append(option('选择字段', ''));
      fields.forEach((f, j) => sel.add(option(norm(f), String(j))));
      sel.value = column;
      const input = el('input');
      input.disabled = column === '';
      input.value = choice;
      input.placeholder = '输入关键词';
      input.setAttribute('aria-label', '筛选值 ' + (i + 1));
      sel.onchange = () => {
        s.draft[i] = [sel.value, ''];
        input.value = '';
        input.disabled = sel.value === '';
        if (!input.disabled) input.focus();
      };
      input.oninput = () => (s.draft[i][1] = input.value);
      unit.append(sel, input);
      form.append(unit);
    });
    const search = el('button', 'btn primary', '查询');
    search.type = 'submit';
    form.onsubmit = (e) => {
      e.preventDefault();
      s.conditions = s.draft.map((v) => v.slice());
      s.page = 1;
      s.selected.clear();
      render();
    };
    const actions = el('div', 'filter-actions');
    actions.append(
      search,
      button('重置', () => {
        s.conditions = [
          ['', ''],
          ['', ''],
          ['', ''],
        ];
        s.draft = s.conditions.map((x) => x.slice());
        s.page = 1;
        s.selected.clear();
        render();
      }),
    );
    form.append(actions);
    panel.append(form);
  }
  function filtered(key) {
    const conditions = stateFor(key).conditions.filter(
      ([col, v]) => col !== '' && v.trim(),
    );
    return records(key).filter((g) =>
      conditions.every(([col, v]) =>
        g.rows.some((r) =>
          value(r[col])
            .toLocaleLowerCase()
            .includes(v.trim().toLocaleLowerCase()),
        ),
      ),
    );
  }
  function shownFields(k) {
    return tables[k].fields
      .map((f, i) => [f, i])
      .filter(([, i]) => !stateFor(k).hidden.has(i));
  }
  function fieldIndex(fields, name) {
    return fields.findIndex((f) => norm(f) === name);
  }
  function control(label, fieldValue, editable, multiline) {
    const box = el('label', 'field');
    box.append(el('span', 'field-label', norm(label)));
    let item;
    if (!editable) {
      item = el('div', 'field-value', fieldValue || '—');
    } else {
      item = el(multiline ? 'textarea' : 'input');
      item.value = fieldValue;
      if (multiline) item.rows = 3;
    }
    box.append(item);
    return { box, item };
  }
  const qualityDetailLabels = [
    ['具体产品编码', '具体产品编码'],
    ['What', 'What · 发生问题'],
    ['Why', 'Why · 标准与实际'],
    ['When', 'When · 发生时间'],
    ['How many', 'How many · 严重程度 / 发生不良率'],
    ['Batch information', 'Batch information · 发生批次号'],
    ['Where', 'Where · 发生地点'],
    ['Other information', 'Other information · 其他信息补充'],
    ['制造原因', '制造原因'],
    ['流出原因', '流出原因'],
    ['编辑时间', '编辑时间'],
  ];
  function detailsFor(group) {
    if (!group) return {};
    if (local.qualityDetails?.[group.id])
      return { ...local.qualityDetails[group.id] };
    const original = /^quality-(\d+)$/.exec(group.id);
    return original
      ? { ...(seed.quality?.details?.[Number(original[1])] || {}) }
      : {};
  }
  function qualityDetailSection(details, edit) {
    const section = el('section', 'detail-block'),
      heading = el('div', 'detail-heading'),
      grid = el('div', 'form-grid');
    heading.append(el('h3', '', '问题明细'));
    section.append(heading, grid);
    for (const [k, label] of qualityDetailLabels) {
      const editable = edit && k !== '编辑时间';
      const field = control(
        label,
        value(details[k]),
        editable,
        k !== '具体产品编码',
      );
      if (editable) field.item.oninput = () => (details[k] = field.item.value);
      grid.append(field.box);
    }
    return section;
  }
  function issueDialog(k, group, edit = false) {
    if (!menuVisible(k)) return;
    if (edit && !can('edit')) {
      if (!group) {
        notify('当前演示身份仅可查看');
        return;
      }
      edit = false;
    }
    const fields = tables[k].fields,
      isNew = !group;
    const rows = group
      ? group.rows.map((r) => r.slice())
      : [fields.map(() => '')];
    const initialDetails = k === 'quality' ? detailsFor(group) : null;
    const details = initialDetails ? { ...initialDetails } : null;
    const idxCode = fieldIndex(fields, '问题编码');
    const measureStart = fields.findIndex((f) =>
      ['临时对策', '改善对策'].includes(norm(f)),
    );
    const editableMeasures = (i) =>
      measureStart >= 0 &&
      i >= measureStart &&
      !['问题状态', '附件', '问题附件'].includes(norm(fields[i]));
    const body = el('div', 'record-detail');
    function fillBody() {
      body.replaceChildren();
      rows.forEach((row, j) => {
        const area = el('section', 'detail-block');
        if (j) {
          const heading = el('div', 'detail-heading');
          heading.append(el('h3', '', '对策 ' + (j + 1)));
          if (edit)
            heading.append(
              button('移除', () => {
                rows.splice(j, 1);
                fillBody();
              }),
            );
          area.append(heading);
        }
        const grid = el('div', 'form-grid');
        fields.forEach((label, i) => {
          if (j && !row[i] && !editableMeasures(i)) return;
          const multiline = /描述|原因|对策|分析|进度|总结|措施|备注/.test(
            norm(label),
          );
          const fromDetail =
            k === 'quality' &&
            !j &&
            ((norm(label) === '异常描述' &&
              qualityDetailLabels
                .slice(1, 8)
                .some(([name]) => details[name])) ||
              (norm(label) === '原因分析' &&
                ['制造原因', '流出原因'].some((name) => details[name])));
          const attachment = label.includes('附件');
          const editable = edit && !fromDetail && !attachment;
          const { box, item } = control(
            label,
            attachment && row[i] === '有附件'
              ? '源单有附件，演示版仅保留标记'
              : row[i],
            editable,
            multiline,
          );
          if (edit && fromDetail)
            box.append(el('small', '', '在下方「问题明细」中修改'));
          if (multiline) box.classList.add('wide');
          if (editable)
            item.oninput = () => {
              row[i] = item.value;
            };
          grid.append(box);
        });
        area.append(grid);
        body.append(area);
      });
      if (k === 'quality') body.append(qualityDetailSection(details, edit));
      if (edit && measureStart >= 0 && issueKeys.includes(k))
        body.append(
          button('添加对策', () => {
            rows.push(fields.map(() => ''));
            fillBody();
          }),
        );
    }
    fillBody();
    const actions = [button(edit ? '取消' : '关闭', () => dialog.close())];
    if (edit)
      actions.push(
        button(
          '保存',
          () => {
            if (!can('edit') || !menuVisible(k)) {
              notify('当前身份没有编辑权限');
              return;
            }
            if (!rows[0].some((v) => v.trim())) {
              notify('请先填写单据信息');
              return;
            }
            if (
              idxCode >= 0 &&
              rows[0][idxCode] &&
              records(k).some(
                (g) =>
                  g.id !== group?.id && g.rows[0][idxCode] === rows[0][idxCode],
              )
            ) {
              notify('问题编码已存在');
              return;
            }
            const id = group?.id || uid();
            if (k === 'quality') {
              const updateText = (field, keys) => {
                const i = fieldIndex(fields, field);
                if (
                  i >= 0 &&
                  keys.some((name) => details[name] !== initialDetails[name])
                ) {
                  rows[0][i] = keys
                    .filter((name) => details[name])
                    .map((name) => name + '：' + details[name])
                    .join('\n');
                }
              };
              updateText(
                '异常描述',
                qualityDetailLabels.slice(1, 8).map(([name]) => name),
              );
              updateText('原因分析', ['制造原因', '流出原因']);
              const now = new Date();
              details['编辑时间'] =
                now.getFullYear() +
                '-' +
                String(now.getMonth() + 1).padStart(2, '0') +
                '-' +
                String(now.getDate()).padStart(2, '0') +
                ' ' +
                now.toTimeString().slice(0, 8);
              (local.qualityDetails ||= {})[id] = details;
            }
            const saved = commit(k, [id], [rows]);
            recordLink(k);
            dialog.close();
            if (isNew) stateFor(k).page = 1;
            render();
            if (saved) notify('已保存到本地');
          },
          'btn primary',
        ),
      );
    openDialog(
      (isNew ? '新增' : edit ? '编辑' : '详情') + ' · ' + titleFor(k),
      body,
      actions,
      true,
    );
    if (group) recordLink(k, group.id, edit);
  }
  function recordLink(k, id = '', edit = false) {
    const query = new URLSearchParams();
    if (id) {
      query.set('record', id);
      if (edit) query.set('edit', '1');
    }
    const hash = '#/' + k + (query.size ? '?' + query : '');
    if (location.hash !== hash)
      try {
        history.replaceState(null, '', hash);
      } catch {}
  }
  function requireSelection(s) {
    if (s.selected.size) return true;
    notify('请先勾选记录');
    return false;
  }
  function removeSelected(k, s) {
    if (!can('delete') || !menuVisible(k)) {
      notify('当前身份没有删除权限');
      return;
    }
    if (!requireSelection(s)) return;
    const ids = [...s.selected];
    openDialog(
      '删除',
      el('p', '', '删除选中的 ' + ids.length + ' 条本地记录？'),
      [
        button('取消', () => dialog.close()),
        button(
          '删除',
          () => {
            if (!can('delete') || !menuVisible(k)) {
              notify('当前身份没有删除权限');
              return;
            }
            commit(
              k,
              ids,
              ids.map(() => null),
            );
            s.selected.clear();
            dialog.close();
            render();
          },
          'btn primary',
        ),
      ],
    );
  }
  function addLesson(k, s) {
    if (!can('edit') || !menuVisible(k)) {
      notify('当前身份没有编辑权限');
      return;
    }
    if (!requireSelection(s)) return;
    const target = lessonDestination(k);
    if (!target || !tables[target]) {
      notify('当前快照没有对应的经验库');
      return;
    }
    if (!menuVisible(target)) {
      notify('当前身份无法访问目标经验库');
      return;
    }
    const source = tables[k].fields,
      dest = tables[target].fields,
      ids = [],
      rows = [];
    const destinations = records(target);
    const existing = new Set(destinations.map((g) => g.id));
    const sourceCode = fieldIndex(source, '问题编码'),
      destCode = fieldIndex(dest, '问题编码');
    const codes = new Set(
      destinations
        .map((g) => value(g.rows[0][destCode]).trim())
        .filter(Boolean),
    );
    let skipped = 0;
    for (const g of records(k).filter((x) => s.selected.has(x.id))) {
      const id = 'local-lesson-' + k + '-' + g.id;
      const code = value(g.rows[0][sourceCode]).trim();
      if (existing.has(id) || (code && codes.has(code))) {
        skipped++;
        continue;
      }
      if (code) codes.add(code);
      const date = new Date(),
        today = [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, '0'),
          String(date.getDate()).padStart(2, '0'),
        ].join('-');
      const build = (r, pos) =>
        dest.map((f) => {
          const n = norm(f);
          if (n === '来源') return pos ? '' : titleFor(k);
          if (n === '加入人') return pos ? '' : auth?.user().name || '仿真账号';
          if (n === '加入时间') return pos ? '' : today;
          if (n === '教训审核状态') return pos ? '' : '待审核';
          let j = fieldIndex(source, n);
          if (j < 0 && n === '对策责任人') j = fieldIndex(source, '责任人');
          if (j < 0 && n === '发生时间')
            j = fieldIndex(source, k === 'audit' ? '审核时间' : '提报时间');
          if (j < 0 && /问题描述|问题点/.test(n))
            j = fieldIndex(source, '异常描述');
          return j >= 0 ? r[j] : '';
        });
      ids.push(id);
      rows.push(g.rows.map(build));
    }
    if (!ids.length) {
      notify('选中的记录已在经验库中');
      return;
    }
    const saved = commit(target, ids, rows);
    if (saved)
      notify(
        '已加入 ' +
          titleFor(target) +
          '，共 ' +
          ids.length +
          ' 条' +
          (skipped ? '，已跳过 ' + skipped + ' 条重复记录' : ''),
      );
  }
  function lessonDestination(k) {
    const expected = k === 'audit' ? 'lessonAudit' : 'lessonQuality';
    return tables[expected] ? expected : 'lessons';
  }
  function columnsDialog(k) {
    const body = el('div', 'column-options'),
      s = stateFor(k),
      hidden = new Set(s.hidden);
    tables[k].fields.forEach((f, i) => {
      const label = el('label'),
        cb = el('input');
      cb.type = 'checkbox';
      cb.checked = !hidden.has(i);
      cb.onchange = () => {
        if (cb.checked) hidden.delete(i);
        else hidden.add(i);
      };
      label.append(cb, document.createTextNode(norm(f)));
      body.append(label);
    });
    openDialog('列设置', body, [
      button('取消', () => dialog.close()),
      button(
        '确定',
        () => {
          if (hidden.size === tables[k].fields.length) {
            notify('请至少保留一列');
            return;
          }
          s.hidden = hidden;
          dialog.close();
          render();
        },
        'btn primary',
      ),
    ]);
  }
  function exportCsv(k, groups) {
    const fields = shownFields(k);
    const quote = (x) => {
      let t = value(x);
      if (/^[\s]*[=+@-]|^[\t\r]/.test(t)) t = "'" + t;
      return '"' + t.replaceAll('"', '""') + '"';
    };
    const rows = [
      fields.map(([f]) => norm(f)),
      ...groups.flatMap((g) => g.rows.map((r) => fields.map(([, i]) => r[i]))),
    ];
    const blob = new Blob(
      ['\uFEFF' + rows.map((r) => r.map(quote).join(',')).join('\r\n')],
      { type: 'text/csv;charset=utf-8' },
    );
    const href = URL.createObjectURL(blob),
      a = el('a');
    a.href = href;
    a.download = titleFor(k) + '.csv';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  function toolbar(panel, k, s, items, writable) {
    const bar = el('div', 'toolbar'),
      left = el('div', 'tool-group'),
      right = el('div', 'tool-group toolbar-end');
    if (writable) {
      if (can('edit'))
        left.append(
          iconButton('plus', '新增', () => issueDialog(k, null, true), 'btn primary'),
        );
      if (can('delete'))
        left.append(button('删除', () => removeSelected(k, s)));
      if (
        can('edit') &&
        issueKeys.includes(k) &&
        menuVisible(lessonDestination(k))
      )
        left.append(button('加入经验库', () => addLesson(k, s)));
    }
    const isFull = $('#shell').classList.contains('is-fullscreen');
    const full = iconButton(isFull ? 'restore' : 'fullscreen', isFull ? '退出表格全屏' : '表格全屏', () => {
      const nowFull = $('#shell').classList.toggle('is-fullscreen');
      full.replaceChildren(glyph(nowFull ? 'restore' : 'fullscreen'), nowFull ? '退出表格全屏' : '表格全屏');
      full.setAttribute('aria-pressed', String(nowFull));
    });
    full.setAttribute('aria-pressed', String(isFull));
    right.append(iconButton('download', '导出', () => exportCsv(k, items)),
      iconButton('columns', '列设置', () => columnsDialog(k)), full);
    bar.append(left, right);
    panel.append(bar);
  }
  function grid(panel, k, items, s, writable) {
    const scroller = el('div', 'table-scroll'),
      t = el('table', 'data-grid');
    t.setAttribute('aria-label', titleFor(k));
    const head = el('thead'),
      tr = el('tr'),
      fields = shownFields(k);
    const page = items.slice((s.page - 1) * s.size, s.page * s.size);
    const selectAll = el('input');
    selectAll.type = 'checkbox';
    selectAll.setAttribute('aria-label', '选择本页');
    selectAll.checked =
      !!page.length && page.every((g) => s.selected.has(g.id));
    selectAll.indeterminate =
      !selectAll.checked && page.some((g) => s.selected.has(g.id));
    selectAll.onchange = () => {
      for (const g of page) {
        if (selectAll.checked) s.selected.add(g.id);
        else s.selected.delete(g.id);
      }
      render();
    };
    if (writable) {
      const th = el('th', 'selection');
      th.append(selectAll);
      tr.append(th);
    }
    for (const [f] of fields) {
      const th = el('th', '', f);
      if (/描述|原因|对策|分析|进度/.test(f)) th.classList.add('long');
      tr.append(th);
    }
    const actions = issueKeys.includes(k) || isLesson(k);
    if (actions) tr.append(el('th', 'actions', '操作'));
    head.append(tr);
    t.append(head);
    const tb = el('tbody');
    for (const g of page) {
      g.rows.forEach((row, j) => {
        const line = el('tr', j ? 'measure-row' : '');
        const status = fieldIndex(tables[k].fields, '问题状态');
        if (status >= 0 && closedStatus(g.rows[0][status]))
          line.classList.add('closed-row');
        if (!j && writable) {
          const td = el('td', 'selection');
          td.rowSpan = g.rows.length;
          const cb = el('input');
          cb.type = 'checkbox';
          cb.checked = s.selected.has(g.id);
          cb.setAttribute('aria-label', '选择记录 ' + g.id);
          cb.onchange = () => {
            if (cb.checked) s.selected.add(g.id);
            else s.selected.delete(g.id);
            selectAll.checked = page.every((x) => s.selected.has(x.id));
            selectAll.indeterminate =
              !selectAll.checked && page.some((x) => s.selected.has(x.id));
          };
          td.append(cb);
          line.append(td);
        }
        for (const [label, i] of fields) {
          const merged =
            g.rows.length > 1 && g.rows.slice(1).every((r) => !r[i]);
          if (j && merged) continue;
          const cell = el('td', '', row[i]);
          if (merged) cell.rowSpan = g.rows.length;
          if (/描述|原因|对策|分析|进度/.test(norm(label)))
            cell.classList.add('long');
          if (can('edit') && k === 'audit' && label.includes('双击'))
            cell.ondblclick = () => issueDialog(k, g, true);
          line.append(cell);
        }
        if (!j && actions) {
          const td = el('td', 'actions');
          td.rowSpan = g.rows.length;
          if (writable && can('edit'))
            td.append(
              button('编辑', () => issueDialog(k, g, true), 'btn primary tiny'),
            );
          td.append(
            button('详情', () => issueDialog(k, g), 'btn primary tiny'),
          );
          line.append(td);
        }
        tb.append(line);
      });
    }
    if (!page.length) {
      const row = el('tr'),
        cell = el('td', 'empty', '暂无数据');
      cell.colSpan = fields.length + 2;
      row.append(cell);
      tb.append(row);
    }
    t.append(tb);
    scroller.append(t);
    panel.append(scroller);
  }
  function pagination(panel, k, s, total) {
    const max = Math.max(1, Math.ceil(total / s.size)),
      p = el('div', 'pagination');
    p.append(el('span', '', '共 ' + total + ' 条'));
    const change = (n) => {
      s.page = Math.min(max, Math.max(1, n));
      render();
    };
    const prev = button('‹', () => change(s.page - 1), 'btn', '上一页');
    prev.disabled = s.page === 1;
    p.append(prev);
    let prior = 0;
    for (const n of [
      ...new Set([
        1,
        max,
        s.page - 1,
        s.page,
        s.page + 1,
        ...(s.page <= 3 ? [2, 3, 4, 5] : []),
      ]),
    ]
      .filter((n) => n >= 1 && n <= max)
      .sort((a, b) => a - b)) {
      if (prior && n > prior + 1) p.append(el('span', '', '…'));
      const b = button(
        n,
        () => change(n),
        'btn ' + (n === s.page ? 'current' : ''),
      );
      if (n === s.page) b.setAttribute('aria-current', 'page');
      p.append(b);
      prior = n;
    }
    const next = button('›', () => change(s.page + 1), 'btn', '下一页');
    next.disabled = s.page >= max;
    p.append(next);
    const size = el('select');
    size.setAttribute('aria-label', '每页条数');
    const sizes = k === 'quality' ? [10, 50, 100, 500] : [10, 20, 30, 40, 50];
    sizes.forEach((n) => size.add(option(n + ' 条/页', n)));
    size.value = s.size;
    size.onchange = () => {
      s.page = 1;
      s.size = Number(size.value);
      render();
    };
    p.append(size);
    const jump = el('input');
    jump.type = 'number';
    jump.min = 1;
    jump.max = max;
    jump.setAttribute('aria-label', '前往页码');
    jump.onkeydown = (e) => {
      if (e.key === 'Enter' && Number.isInteger(jump.valueAsNumber)) {
        change(jump.valueAsNumber);
      }
    };
    p.append(el('span', '', '前往'), jump);
    panel.append(p);
  }
  function tableView(k) {
    const t = tables[k];
    if (!t) {
      workspace.append(el('div', 'panel empty', '当前快照未包含此页面的数据'));
      return;
    }
    const panel = el('section', 'panel'),
      s = stateFor(k),
      items = filtered(k),
      writable =
        (issueKeys.includes(k) || isLesson(k)) &&
        (can('edit') || can('delete'));
    filters(panel, t.fields, s);
    toolbar(panel, k, s, items, writable);
    s.page = Math.min(s.page, Math.max(1, Math.ceil(items.length / s.size)));
    grid(panel, k, items, s, writable);
    pagination(panel, k, s, items.length);
    workspace.append(panel);
  }
  function counts(groups, col) {
    const result = new Map();
    if (col < 0) return result;
    for (const g of groups) {
      const text = g.rows[0][col] || '未填写';
      result.set(text, (result.get(text) || 0) + 1);
    }
    return new Map([...result].sort((a, b) => b[1] - a[1]));
  }
  function chart(panel, label, data) {
    const section = el('section', 'chart'),
      rows = el('div', 'bars');
    section.append(el('h3', '', label));
    const max = Math.max(1, ...data.values());
    for (const [name, n] of data) {
      const r = el('div', 'bar-row'),
        track = el('div', 'bar-track'),
        bar = el('span', 'bar');
      bar.style.width = (n / max) * 100 + '%';
      track.append(bar);
      r.append(el('span', 'legend', name), track, el('b', '', n));
      rows.append(r);
    }
    if (!data.size) rows.append(el('p', 'empty', '暂无数据'));
    section.append(rows);
    panel.append(section);
  }
  const boardDates = { start: '', end: '' };
  const ringColors = [
    '#65b0ff',
    '#47d5c2',
    '#ac8dff',
    '#efb868',
    '#6cd97d',
    '#eb8ea4',
    '#7ed8ff',
    '#a0aeee',
    '#c9d56d',
    '#de9ef2',
  ];
  function ring(panel, title, data) {
    const card = el('section', 'ring-card'),
      wrap = el('div', 'ring-wrap'),
      plot = el('div', 'ring-plot'),
      legend = el('ul', 'ring-legend'),
      center = el('div', 'ring-center');
    const total = [...data.values()].reduce((a, b) => a + b, 0);
    const stops = [];
    let offset = 0,
      i = 0;
    for (const [name, n] of data) {
      const color = ringColors[i++ % ringColors.length],
        end = offset + (n / total) * 100;
      stops.push(color + ' ' + offset + '% ' + end + '%');
      offset = end;
      const li = el('li'),
        swatch = el('i');
      swatch.style.backgroundColor = color;
      li.append(swatch, el('span', '', name), el('strong', '', n));
      li.title = name + ' · ' + ((n / total) * 100).toFixed(1) + '%';
      legend.append(li);
    }
    if (stops.length)
      plot.style.background = 'conic-gradient(' + stops.join(',') + ')';
    center.append(el('strong', '', total), el('small', '', '条'));
    plot.append(center);
    wrap.append(plot, legend);
    card.append(el('h2', '', title), wrap);
    panel.append(card);
  }
  function qualityDashboard() {
    const t = tables.quality,
      p = el('section', 'quality-board'),
      head = el('header', 'board-head');
    head.append(
      button('‹ 返回', () => go('quality'), 'btn board-back'),
      el('h1', '', '质量反馈数据看板'),
    );
    const form = el('form', 'board-dates'),
      start = el('input'),
      end = el('input');
    for (const [input, label, part] of [
      [start, '提报开始日期', 'start'],
      [end, '提报截止日期', 'end'],
    ]) {
      input.type = 'date';
      input.setAttribute('aria-label', label);
      input.value = boardDates[part];
    }
    const apply = el('button', 'btn', '查询');
    apply.type = 'submit';
    form.append(
      el('span', '', '提报时间'),
      start,
      el('span', '', '至'),
      end,
      apply,
      button('重置', () => {
        boardDates.start = '';
        boardDates.end = '';
        render();
      }),
    );
    form.onsubmit = (e) => {
      e.preventDefault();
      if (start.value && end.value && start.value > end.value) {
        notify('截止日期应晚于或等于开始日期');
        return;
      }
      boardDates.start = start.value;
      boardDates.end = end.value;
      render();
    };
    head.append(form);
    p.append(head);
    if (!t) {
      p.append(el('p', 'empty', '当前快照未包含质量反馈数据'));
      workspace.append(p);
      return;
    }
    const dateIndex = fieldIndex(t.fields, '提报时间');
    const groups = records('quality').filter((g) => {
      if (!boardDates.start && !boardDates.end) return true;
      const d = value(g.rows[0][dateIndex]).slice(0, 10).replaceAll('/', '-');
      return (
        d &&
        (!boardDates.start || d >= boardDates.start) &&
        (!boardDates.end || d <= boardDates.end)
      );
    });
    const byField = (name) => counts(groups, fieldIndex(t.fields, name));
    const status = byField('问题状态');
    let closed = 0;
    for (const [s, n] of status)
      if (/^(已)?(关闭|结案|完成)$/.test(s.trim())) closed += n;
    const baseline =
      groups.length === 397 &&
      !boardDates.start &&
      !boardDates.end &&
      !Object.keys(local.quality || {}).length;
    const rate = baseline
      ? '98.00%'
      : groups.length
        ? ((closed / groups.length) * 100).toFixed(2) + '%'
        : '—';
    const stats = el('div', 'board-summary');
    const issueTotal = el('div', 'summary-number'),
      closeRate = el('div', 'summary-number');
    issueTotal.append(
      el('small', '', '问题总数'),
      el('strong', '', groups.length),
    );
    closeRate.append(el('small', '', '结案率'), el('strong', '', rate));
    stats.append(
      issueTotal,
      closeRate,
      el(
        'small',
        'board-note',
        baseline
          ? '线上结案率快照；按主单计算为 ' +
              closed +
              ' / ' +
              groups.length +
              '（' +
              percent(closed, groups.length) +
              '）'
          : '按当前范围内已关闭、已结案或已完成的主单统计',
      ),
    );
    p.append(stats);
    const rings = el('div', 'ring-grid');
    for (const [title, f] of [
      ['LOOP 分布', 'LOOP'],
      ['提报人分布', '提报人'],
      ['问题状态', '问题状态'],
      ['重复发生', '重复发生'],
    ])
      ring(rings, title, byField(f));
    const bars = el('div', 'board-bars');
    chart(bars, '客户', byField('客户'));
    chart(bars, '产品', byField('产品'));
    p.append(rings, bars);
    workspace.append(p);
  }
  const auditFilters = { module: '', client: '', start: '', end: '' };
  const percent = (n, total) =>
    total ? ((100 * n) / total).toFixed(2) + '%' : '—';
  const closedStatus = (s) => /^(已)?(关闭|结案|完成)$/.test(value(s).trim());
  function auditFiltersForm(all, fields) {
    const form = el('form', 'board-dates'),
      inputs = {};
    for (const [name, label] of [
      ['module', '模块'],
      ['client', '客户'],
    ]) {
      const select = el('select');
      select.setAttribute('aria-label', label);
      select.add(option('全部' + label, ''));
      const vals = counts(all, fieldIndex(fields, label));
      [...vals.keys()]
        .filter((x) => x !== '未填写')
        .sort()
        .forEach((v) => select.add(option(v, v)));
      select.value = auditFilters[name];
      inputs[name] = select;
      form.append(select);
    }
    form.append(el('span', '', '审核时间'));
    for (const [name, label] of [
      ['start', '审核开始日期'],
      ['end', '审核截止日期'],
    ]) {
      if (name === 'end') form.append(el('span', '', '至'));
      const input = el('input');
      input.type = 'date';
      input.value = auditFilters[name];
      input.setAttribute('aria-label', label);
      inputs[name] = input;
      form.append(input);
    }
    const apply = el('button', 'btn', '查询');
    apply.type = 'submit';
    form.append(
      apply,
      button('重置', () => {
        Object.keys(auditFilters).forEach((k) => (auditFilters[k] = ''));
        render();
      }),
    );
    form.onsubmit = (e) => {
      e.preventDefault();
      if (
        inputs.start.value &&
        inputs.end.value &&
        inputs.start.value > inputs.end.value
      ) {
        notify('截止日期应晚于或等于开始日期');
        return;
      }
      Object.entries(inputs).forEach(
        ([k, input]) => (auditFilters[k] = input.value),
      );
      render();
    };
    return form;
  }
  function auditMeasures(panel, label, groups, at) {
    const stats = new Map();
    for (const g of groups) {
      for (const row of g.rows) {
        if (
          ![
            '改善对策',
            '原因分析',
            '对策状态',
            '责任人',
            '计划完成时间',
            '实际完成时间',
          ].some((f) => row[at(f)])
        )
          continue;
        const name = row[at(label)] || g.rows[0][at(label)] || '未填写',
          agg = stats.get(name) || { count: 0, closed: 0 };
        agg.count++;
        if (closedStatus(row[at('对策状态')])) agg.closed++;
        stats.set(name, agg);
      }
    }
    const section = el('section', 'chart'),
      list = el('div', 'bars'),
      max = Math.max(1, ...[...stats.values()].map((v) => v.count));
    section.append(el('h2', '', label + '对策数量 / 结案率'));
    for (const [name, item] of [...stats].sort(
      (a, b) => b[1].count - a[1].count,
    )) {
      const r = el('div', 'audit-rank'),
        track = el('div', 'bar-track'),
        bar = el('span', 'bar');
      bar.style.width = (item.count / max) * 100 + '%';
      track.append(bar);
      r.append(
        el('span', 'legend', name),
        track,
        el('b', '', item.count),
        el('small', '', percent(item.closed, item.count)),
      );
      list.append(r);
    }
    if (!stats.size) list.append(el('p', 'empty', '暂无数据'));
    section.append(list);
    panel.append(section);
  }
  function auditDashboard() {
    const t = tables.audit,
      p = el('section', 'quality-board audit-board'),
      head = el('header', 'board-head');
    head.append(
      button('‹ 返回', () => go('audit'), 'btn board-back'),
      el('h1', '', '审核反馈数据看板'),
    );
    p.append(head);
    if (!t) {
      p.append(el('p', 'empty', '当前快照未包含审核问题反馈数据'));
      workspace.append(p);
      return;
    }
    const all = records('audit'),
      at = (name) => fieldIndex(t.fields, name);
    head.append(auditFiltersForm(all, t.fields));
    const groups = all.filter((g) => {
      const row = g.rows[0],
        date = value(row[at('审核时间')]).slice(0, 10).replaceAll('/', '-');
      return (
        (!auditFilters.module || row[at('模块')] === auditFilters.module) &&
        (!auditFilters.client || row[at('客户')] === auditFilters.client) &&
        (!auditFilters.start || (date && date >= auditFilters.start)) &&
        (!auditFilters.end || (date && date <= auditFilters.end))
      );
    });
    const months = new Map();
    let delayed = 0,
      closed = 0;
    for (const g of groups) {
      let label =
        value(g.rows[0][at('审核时间')]).slice(0, 7).replaceAll('/', '-') ||
        '未填写';
      months.set(label, (months.get(label) || 0) + 1);
      if (closedStatus(g.rows[0][at('问题状态')])) closed++;
      if (
        g.rows.some((r) =>
          /^(是|已延期|延期|延迟|true|1)$/i.test(
            value(r[at('是否延期')]).trim(),
          ),
        )
      )
        delayed++;
    }
    const layout = el('div', 'audit-layout'),
      plots = el('div', 'audit-plots'),
      top = el('div', 'audit-top-charts'),
      totals = el('aside', 'audit-totals');
    chart(
      top,
      '月份分布',
      new Map([...months].sort((a, b) => a[0].localeCompare(b[0]))),
    );
    ring(top, '问题状态', counts(groups, at('问题状态')));
    ring(
      top,
      '延迟',
      new Map([
        ['延迟', delayed],
        ['未延迟', groups.length - delayed],
      ]),
    );
    const bars = el('div', 'board-bars');
    auditMeasures(bars, '责任部门', groups, at);
    auditMeasures(bars, '客户', groups, at);
    plots.append(top, bars);
    for (const [label, n] of [
      ['问题总数', groups.length],
      ['未完成数', groups.length - closed],
      ['延迟数', delayed],
      ['已关闭数', closed],
      ['结案率', percent(closed, groups.length)],
    ]) {
      const block = el('div', 'summary-number');
      block.append(el('small', '', label), el('strong', '', n));
      totals.append(block);
    }
    totals.append(el('small', 'board-note', '延迟数包含已关闭且曾延期的主单'));
    layout.append(plots, totals);
    p.append(layout);
    workspace.append(p);
  }
  function home() {
    const panel = el('section', 'panel home-panel');
    panel.append(el('h2', '', 'QDS'));
    for (const k of ['quality', 'audit', 'summary'].filter(menuVisible)) {
      const link = button('', () => go(k), 'home-link');
      link.append(
        el('span', '', titleFor(k)),
        el('strong', '', String(records(k).length)),
        el('small', '', '条'),
      );
      panel.append(link);
    }
    workspace.append(panel);
  }
  function render() {
    const [route, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
    key =
      Object.hasOwn(routes, route) || Object.hasOwn(tables, route)
        ? route
        : 'quality';
    if (!menuVisible(key)) {
      key = 'home';
      recordLink(key);
    }
    if (isLesson(key)) groupsOpen.add('lessongroup');
    if (isAuth(key)) groupsOpen.add('permission');
    $('#shell').classList.toggle(
      'board-open',
      key === 'qualityBoard' || key === 'auditBoard',
    );
    navigation();
    if (auth) {
      const selector = $('#account-switch'),
        user = auth.user();
      selector.replaceChildren(
        ...auth.listUsers().map((u) => option(u.name + ' · ' + u.role, u.id)),
      );
      selector.value = user.id;
      $('.profile b').textContent = user.name;
      $('.profile small').textContent = user.role + ' · 本地仿真';
    }
    workspace.replaceChildren();
    document.title = titleFor(key) + ' · QDS';
    if (key !== 'qualityBoard' && key !== 'auditBoard') {
      const heading = el('header', 'page-heading');
      const parentTitle = isLesson(key) ? '经验库' : isAuth(key) ? '权限管理' : '';
      if (parentTitle) heading.append(el('span', 'page-parent', parentTitle), glyph('caret', 'page-separator'));
      heading.append(el('h1', '', titleFor(key)));
      workspace.append(heading);
    }
    if (key === 'home') home();
    else if (isAuth(key)) {
      const panel = el('section', 'panel');
      workspace.append(panel);
      if (auth) auth.render(panel, key, render);
      else panel.append(el('p', 'empty', '权限演示组件未加载'));
    } else if (key === 'qualityBoard') qualityDashboard();
    else if (key === 'auditBoard') auditDashboard();
    else {
      const params = new URLSearchParams(query),
        id = params.get('record');
      const group = id ? records(key).find((g) => g.id === id) : null;
      if (group) {
        const s = stateFor(key),
          pos = filtered(key).findIndex((g) => g.id === id);
        if (pos >= 0) s.page = Math.floor(pos / s.size) + 1;
      }
      tableView(key);
      if (group) issueDialog(key, group, params.get('edit') === '1');
      else if (id) {
        recordLink(key);
        notify('这条本地记录已不存在');
      }
    }
  }
  $('#collapse').onclick = () => {
    setSidebar(!menuExpanded());
    if (smallScreen.matches && menuExpanded()) $('#navigation button').focus();
  };
  function dismissMobileNav() {
    setSidebar(false);
    $('#collapse').focus();
  }
  $('#nav-scrim').onclick = dismissMobileNav;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && smallScreen.matches && mobileExpanded) dismissMobileNav();
  });
  smallScreen.addEventListener('change', () => { mobileExpanded = false; updateSidebar(); });
  updateSidebar();
  $('#home').replaceChildren(glyph('home'));
  $('#fullscreen').replaceChildren(glyph('fullscreen'));
  document.addEventListener('fullscreenchange', () => {
    const b = $('#fullscreen'), active = Boolean(document.fullscreenElement);
    b.title = active ? '退出全屏' : '全屏';
    b.setAttribute('aria-label', b.title);
    b.replaceChildren(glyph(active ? 'restore' : 'fullscreen'));
  });
  $('#fullscreen').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.documentElement.requestFullscreen)
      document.documentElement
        .requestFullscreen()
        .catch(() => $('#shell').classList.toggle('is-fullscreen'));
    else $('#shell').classList.toggle('is-fullscreen');
  };
  $('#home').onclick = () => go('home');
  $('#account-switch').onchange = (e) => {
    if (!auth) return;
    auth.switchUser(e.target.value);
    if (dialog.open) dialog.close();
    if (location.hash.includes('?record=')) recordLink(key);
    Object.values(views).forEach((s) => s.selected.clear());
    render();
  };
  window.addEventListener('hashchange', () => {
    if (dialog.open) dialog.close();
    render();
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open && location.hash.startsWith('#/' + key + '?record='))
      recordLink(key);
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  });
  render();
})();
