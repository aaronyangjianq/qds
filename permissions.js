(() => {
  'use strict';
  const storageKey = window.QDS_SOURCE?.permissionsKey || 'qds.demo.permissions.v1';
  const accountStore = () => window.QDS_SOURCE?.kind === 'original' ? sessionStorage : localStorage;
  const accounts = [
    { id: 'demo-operator', name: '演示经办员', roleId: 'operator' },
    { id: 'demo-reader', name: '演示查看员', roleId: 'reader' },
    { id: 'demo-admin', name: '演示管理员', roleId: 'admin' },
  ];
  const roles = [
    { id: 'operator', name: '经办' },
    { id: 'reader', name: '只读' },
    { id: 'admin', name: '管理员' },
  ];
  const menus = {
    home: '首页', quality: '质量反馈', audit: '审核问题反馈',
    qualityBoard: '质量反馈数据看板', auditBoard: '审核反馈数据看板', summary: '审核问题总数据表',
    lessonQuality: '经验库 · 质量反馈', lessonAudit: '经验库 · 审核反馈',
    lessonQualityNew: '经验库 · 品质新增反馈', lessonRD: '经验库 · 研发反馈',
    demoUsers: '权限管理 · 用户管理', demoRoles: '权限管理 · 角色管理', demoMenus: '权限管理 · 菜单管理',
  };
  const permanentMenus = new Set(['home', 'quality', 'demoUsers', 'demoRoles', 'demoMenus']);
  const actions = { view: '查看', export: '导出', edit: '新增和编辑', delete: '删除记录', configure: '权限配置' };
  function readStore() {
    try { return JSON.parse(accountStore().getItem(storageKey) || '{}') || {}; } catch { return {}; }
  }
  const persisted = readStore();
  const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const validCustom = r => r && typeof r.id === 'string' && /^custom-[a-zA-Z0-9-]{1,80}$/.test(r.id) &&
    typeof r.name === 'string' && r.name.trim().length > 0 && r.name.length <= 24;
  const custom = Array.isArray(persisted.custom) ? persisted.custom.filter(validCustom).map(r => ({
    id: r.id, name: r.name.trim(), edit: !!r.edit, delete: !!r.edit && !!r.delete,
  })).filter((r,i,all) => all.findIndex(t => t.id === r.id || t.name === r.name) === i && !roles.some(t => t.name === r.name)) : [];
  const state = {
    active: accounts.some(a => a.id === persisted.active) ? persisted.active : accounts[0].id,
    custom, assignments: {}, hidden: {}, operatorEdit: persisted.operatorEdit !== false,
  };
  const allRoles = () => [...roles, ...state.custom];
  const getRole = id => allRoles().find(r => r.id === id);
  for (const a of accounts) {
    const assigned = persisted.assignments?.[a.id];
    state.assignments[a.id] = a.id !== 'demo-admin' && getRole(assigned) ? assigned : a.roleId;
  }
  for (const r of allRoles()) {
    const saved = persisted.hidden?.[r.id];
    state.hidden[r.id] = Array.isArray(saved) ? saved.filter(m => owns(menus,m) && !permanentMenus.has(m)) : [];
  }
  let storageAvailable = true;
  function save() {
    try { accountStore().setItem(storageKey, JSON.stringify(state)); storageAvailable = true; }
    catch { storageAvailable = false; }
  }
  function listUsers() {
    return accounts.map(a => ({ id: a.id, name: a.name, role: getRole(state.assignments[a.id]).name }));
  }
  const user = () => listUsers().find(a => a.id === state.active);
  function switchUser(id) {
    if (!accounts.some(a => a.id === id)) return false;
    state.active = id;
    save();
    return true;
  }
  function allowed(roleId, action) {
    if (['view','read','detail','export'].includes(action)) return true;
    if (action.startsWith('menu:')) {
      const raw = action.slice(5);
      const key = raw === 'lessons' ? 'lessonQuality' : raw;
      if (['permission','lessongroup'].includes(key)) return true;
      return owns(menus,key) && (roleId === 'admin' || permanentMenus.has(key) || !(state.hidden[roleId] || []).includes(key));
    }
    if (!owns(actions,action)) return false;
    if (roleId === 'admin') return true;
    if (action === 'configure') return false;
    if (roleId === 'reader') return false;
    if (roleId === 'operator') return action === 'edit' && state.operatorEdit;
    return !!getRole(roleId)?.[action];
  }
  const can = action => typeof action === 'string' && allowed(state.assignments[state.active], action);
  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function makeButton(text, fn, primary = false) {
    const b = element('button', text, primary ? 'btn primary' : 'btn');
    b.type = 'button'; b.onclick = fn; return b;
  }
  function checkbox(checked, label, disabled) {
    const box = element('input'); box.type = 'checkbox'; box.checked = checked;
    box.disabled = disabled; box.setAttribute('aria-label', label); return box;
  }
  function makeTable(panel, labels) {
    const wrapper = element('div', undefined, 'auth-table-wrap');
    const table = element('table', undefined, 'auth-table');
    const thead = table.createTHead().insertRow();
    for (const name of labels) { const th = element('th',name); th.scope='col'; thead.append(th); }
    wrapper.append(table); panel.append(wrapper); return table.createTBody();
  }
  function cell(row, item) {
    const c = row.insertCell();
    if (typeof item === 'string') c.textContent = item; else c.append(item);
  }
  function render(panel, route, onChange) {
    panel.replaceChildren();
    const title = {demoUsers:'用户管理',demoRoles:'角色管理',demoMenus:'菜单管理'}[route];
    if (!title) return;
    const header = element('header',undefined,'auth-heading');
    header.append(element('h2',title),element('span',user().name+' · '+user().role,'auth-account'));
    panel.append(header);
    const admin = can('configure');
    const note = element('p',undefined,'auth-note');
    const status = element('p','', 'auth-status');
    status.setAttribute('role','status'); panel.append(note);
    const changed = message => {
      save();
      if (typeof onChange === 'function') onChange(); else render(panel,route);
      const notice = panel.isConnected ? panel.querySelector('.auth-status') : document.querySelector('.auth-status');
      if (notice) notice.textContent = storageAvailable ? message : message+'。浏览器存储不可用，本次更改仅在当前页面保留。';
    };
    if (route === 'demoUsers') {
      note.textContent = '顶部可切换演示账号。管理员可以更改其他演示账号的角色。';
      const body = makeTable(panel,['演示账号','角色','当前账号']);
      for (const a of listUsers()) {
        const row = body.insertRow(); cell(row,a.name);
        if (admin && a.id !== 'demo-admin') {
          const sel = element('select'); sel.setAttribute('aria-label',a.name+'的角色');
          for (const r of allRoles()) sel.add(new Option(r.name,r.id));
          sel.value=state.assignments[a.id]; sel.onchange=()=>{
            if (!can('configure') || !getRole(sel.value)) return;
            state.assignments[a.id] = sel.value; changed('已更新账号角色');
          };
          cell(row,sel);
        } else cell(row,a.role);
        cell(row,a.id===state.active?'当前使用':'—');
      }
    } else if (route === 'demoRoles') {
      note.textContent = '内置角色保留基础权限。管理员可调整经办的编辑权限，或新增自定义角色分配编辑和删除权限。';
      const body = makeTable(panel,['角色',...Object.values(actions),'管理']);
      for (const r of allRoles()) {
        const row = body.insertRow(); cell(row,r.name);
        const customRole = state.custom.find(v=>v.id===r.id);
        for (const [action,label] of Object.entries(actions)) {
          const changeable = (r.id==='operator' && action==='edit') || (customRole && ['edit','delete'].includes(action));
          const box=checkbox(allowed(r.id,action),r.name+' · '+label,!admin||!changeable|| (action==='delete'&&!customRole?.edit));
          box.onchange=()=>{
            if (!can('configure') || !changeable) return;
            if (r.id==='operator') state.operatorEdit=box.checked;
            else {
              customRole[action] = box.checked;
              if (!customRole.edit) customRole.delete = false;
            }
            changed('已更新角色权限');
          };
          cell(row,box);
        }
        if (admin && customRole) {
          const inUse = Object.values(state.assignments).includes(r.id);
          const remove=makeButton(inUse?'使用中':'移除角色',()=>{
            if (!can('configure') || Object.values(state.assignments).includes(r.id)) return;
            state.custom=state.custom.filter(v=>v.id!==r.id); delete state.hidden[r.id]; changed('已移除角色');
          });
          remove.disabled=inUse; cell(row, remove);
        } else cell(row,customRole?'自定义':'内置');
      }
      if (admin) {
        const form = element('form',undefined,'auth-add');
        const name = element('input'); name.placeholder='新角色名称';name.maxLength=24;name.required=true;name.setAttribute('aria-label','新角色名称');
        const add=element('button','新增角色','btn primary');add.type='submit';form.append(name,add);
        form.onsubmit=e=>{
          e.preventDefault();
          if (!can('configure')) return;
          const label=name.value.trim();
          if (!label || allRoles().some(v=>v.name===label)) {status.textContent='请输入未使用的角色名称';name.focus();return;}
          const id='custom-'+(globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2));
          state.custom.push({id,name:label,edit:false,delete:false});state.hidden[id]=[];changed('已添加自定义角色');
        };panel.append(form);
      }
    } else {
      note.textContent = '按角色设置业务菜单。首页、质量反馈和权限管理始终可见。';
      const visibleRoles=admin?allRoles():[getRole(state.assignments[state.active])];
      const body=makeTable(panel,['菜单',...visibleRoles.map(r=>r.name)]);
      for (const [key,label] of Object.entries(menus)) {
        const row=body.insertRow();cell(row,label);
        for (const r of visibleRoles) {
          const locked=!admin||r.id==='admin'||permanentMenus.has(key);
          const box=checkbox(allowed(r.id,'menu:'+key),r.name+' · '+label,locked);
          box.onchange=()=>{
            if (!can('configure')||locked) return;
            const hidden=new Set(state.hidden[r.id]||[]);
            if (box.checked) hidden.delete(key); else hidden.add(key);
            state.hidden[r.id]=[...hidden];changed('已更新菜单权限');
          };cell(row,box);
        }
      }
    }
    panel.append(status);
  }
  window.QDS_AUTH = Object.freeze({user,listUsers,switchUser,can,render});
})();
