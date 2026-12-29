const customers=[
{id:1,name:'John Sean',account:'•••• 4821',email:'john.sean@example.test',status:'Active'},
{id:2,name:'Amara Okafor',account:'•••• 1934',email:'amara.okafor@example.test',status:'Active'},
{id:3,name:'Daniel Musa',account:'•••• 7280',email:'daniel.musa@example.test',status:'Suspended'},
{id:4,name:'Zainab Bello',account:'•••• 5602',email:'zainab.bello@example.test',status:'Active'}
];
const transactions=[
['SB-20301','John Sean','Salary credit','29 Dec 2026','₦850,000.00','Credit'],
['SB-20300','Amara Okafor','Grocery purchase','28 Dec 2026','₦42,500.00','Debit'],
['SB-20299','Daniel Musa','Utility bill','28 Dec 2026','₦18,000.00','Debit'],
['SB-20298','Zainab Bello','Demo transfer received','27 Dec 2026','₦75,000.00','Credit'],
['SB-20297','John Sean','Internet subscription','27 Dec 2026','₦12,000.00','Debit'],
['SB-20296','Amara Okafor','Demo deposit','26 Dec 2026','₦100,000.00','Credit']
];
const $=id=>document.getElementById(id);
function renderCustomers(){const q=$('customerSearch').value.toLowerCase();const list=customers.filter(c=>(c.name+' '+c.email+' '+c.account).toLowerCase().includes(q));$('customerRows').innerHTML=list.map(c=>`<tr><td><b>${c.name}</b></td><td>${c.account}</td><td>${c.email}</td><td><span class="status ${c.status==='Suspended'?'suspended':''}">${c.status}</span></td><td><button data-id="${c.id}">${c.status==='Active'?'Suspend':'Activate'}</button></td></tr>`).join('')||'<tr><td colspan="5">No matching sample customers.</td></tr>';document.querySelectorAll('[data-id]').forEach(b=>b.addEventListener('click',()=>{const c=customers.find(x=>x.id===Number(b.dataset.id));c.status=c.status==='Active'?'Suspended':'Active';render()}));}
function render(){renderCustomers();$('totalCustomers').textContent=customers.length;$('totalTransactions').textContent=transactions.length;$('activeCustomers').textContent=customers.filter(c=>c.status==='Active').length;$('suspendedCustomers').textContent=customers.filter(c=>c.status==='Suspended').length;$('transactionRows').innerHTML=transactions.map(t=>`<tr><td>${t[0]}</td><td>${t[1]}</td><td>${t[2]}</td><td>${t[3]}</td><td>${t[4]}</td><td>${t[5]}</td></tr>`).join('')}
$('customerSearch').addEventListener('input',renderCustomers);render();
