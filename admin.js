(() => {
  'use strict';
  const ADMIN_EMAIL = 'admin@seanbank.test';
  const ADMIN_PASSWORD = 'AdminDemo2026!'; // Public demo credential; NOT secure authentication.
  const CUSTOMER_KEY = 'seanBankAdminDemoCustomersV2';
  const SESSION_KEY = 'seanBankAdminDemoSessionV2';
  const initialCustomers = [
    {id:1,name:'John Sean',account:'•••• 4821',email:'john.sean@example.test',status:'Active'},
    {id:2,name:'Amara Okafor',account:'•••• 1934',email:'amara.okafor@example.test',status:'Active'},
    {id:3,name:'Daniel Musa',account:'•••• 7280',email:'daniel.musa@example.test',status:'Deactivated'},
    {id:4,name:'Zainab Bello',account:'•••• 5602',email:'zainab.bello@example.test',status:'Active'}
  ];
  const transactions = [
    ['SB-20301','John Sean','Salary credit','29 Dec 2026','₦850,000.00','Credit'],
    ['SB-20300','Amara Okafor','Grocery purchase','28 Dec 2026','₦42,500.00','Debit'],
    ['SB-20299','Daniel Musa','Utility bill','28 Dec 2026','₦18,000.00','Debit'],
    ['SB-20298','Zainab Bello','Demo transfer received','27 Dec 2026','₦75,000.00','Credit'],
    ['SB-20297','John Sean','Internet subscription','27 Dec 2026','₦12,000.00','Debit'],
    ['SB-20296','Amara Okafor','Demo deposit','26 Dec 2026','₦100,000.00','Credit']
  ];
  const $ = id => document.getElementById(id);
  let customers = loadCustomers();
  function loadCustomers(){
    try { const saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY)); if(Array.isArray(saved) && saved.length) return saved; } catch(e) {}
    return initialCustomers.map(c => ({...c}));
  }
  function saveCustomers(){ try { localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customers)); } catch(e) { $('statusMessage').textContent = 'This browser could not save the demo changes.'; } }
  function showAdmin(){ $('adminGate').hidden = true; $('adminApp').hidden = false; render(); }
  function showLogin(){ $('adminApp').hidden = true; $('adminGate').hidden = false; }
  function renderCustomers(){
    const q = $('customerSearch').value.trim().toLowerCase();
    const filtered = customers.filter(c => `${c.name} ${c.email} ${c.account}`.toLowerCase().includes(q));
    $('customerRows').innerHTML = filtered.map(c => `<tr><td><b>${escapeHtml(c.name)}</b></td><td>${escapeHtml(c.account)}</td><td>${escapeHtml(c.email)}</td><td><span class="status ${c.status === 'Deactivated' ? 'suspended' : ''}">${c.status}</span></td><td><button type="button" class="toggle-status" data-id="${c.id}">${c.status === 'Active' ? 'Deactivate' : 'Activate'}</button></td></tr>`).join('') || '<tr><td colspan="5">No matching sample customers.</td></tr>';
  }
  function render(){
    renderCustomers();
    $('totalCustomers').textContent = customers.length;
    $('totalTransactions').textContent = transactions.length;
    $('activeCustomers').textContent = customers.filter(c => c.status === 'Active').length;
    $('suspendedCustomers').textContent = customers.filter(c => c.status === 'Deactivated').length;
    $('transactionRows').innerHTML = transactions.map(t => `<tr>${t.map(v => `<td>${escapeHtml(v)}</td>`).join('')}</tr>`).join('');
  }
  function escapeHtml(value){ return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
  $('adminLoginForm').addEventListener('submit', event => {
    event.preventDefault();
    const email = $('adminEmail').value.trim().toLowerCase();
    const password = $('adminPassword').value;
    if(email === ADMIN_EMAIL && password === ADMIN_PASSWORD){ sessionStorage.setItem(SESSION_KEY,'yes'); $('loginMessage').textContent = ''; $('adminPassword').value = ''; showAdmin(); }
    else { $('loginMessage').textContent = 'Incorrect demo admin email or password. Please try again.'; }
  });
  $('adminLogout').addEventListener('click', () => { sessionStorage.removeItem(SESSION_KEY); showLogin(); });
  $('customerSearch').addEventListener('input', renderCustomers);
  $('customerRows').addEventListener('click', event => {
    const button = event.target.closest('button[data-id]');
    if(!button) return;
    const customer = customers.find(c => c.id === Number(button.dataset.id));
    if(!customer) return;
    customer.status = customer.status === 'Active' ? 'Deactivated' : 'Active';
    saveCustomers();
    $('statusMessage').textContent = `${customer.name}'s sample account is now ${customer.status.toLowerCase()}.`;
    render();
  });
  if(sessionStorage.getItem(SESSION_KEY) === 'yes') showAdmin(); else showLogin();
})();
