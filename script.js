
// Sean Bank fictional demo: Supabase Auth + database integration.
// No real payments are processed.
(async function () {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const supabase = createClient(
    "https://roojqvtlhjregbitlaid.supabase.co",
    "sb_publishable_F-Z2HPd_pzF1m2Bo0PPtXA_CvHHleWz"
  );

  const initialTransactions = [
    {name:"Salary payment",detail:"Monthly salary · Transfer",date:today(),ref:"SB-102948",amount:850000,type:"income",icon:"↙"},
    {name:"Shoprite Mall",detail:"Shopping · Card payment",date:"28 Dec 2026",ref:"SB-102947",amount:-125000,type:"expense",icon:"▣"},
    {name:"Internet subscription",detail:"Bills & utilities",date:"27 Dec 2026",ref:"SB-102946",amount:-18000,type:"expense",icon:"⌁"},
    {name:"Transfer from Alex",detail:"Received · Sean Bank",date:"25 Dec 2026",ref:"SB-102945",amount:75000,type:"income",icon:"↘"},
    {name:"Restaurant payment",detail:"Food & dining",date:"23 Dec 2026",ref:"SB-102944",amount:-24500,type:"expense",icon:"♨"},
    {name:"Electricity bill",detail:"Bills & utilities",date:"21 Dec 2026",ref:"SB-102943",amount:-50000,type:"expense",icon:"ϟ"},
    {name:"Transport",detail:"Ride payment",date:"19 Dec 2026",ref:"SB-102942",amount:-12000,type:"expense",icon:"⌖"}
  ];

  const originalBalance = 2450000;
  let balance = originalBalance;
  let transactions = [...initialTransactions];
  let hidden = false;
  let cardFrozen = false;
  let currentUser = null;
  let currentAccount = null;

  const DEMO_STATE_KEY = "seanBankDemoStateV2";
  const $ = id => document.getElementById(id);
  const fmt = n => "₦ " + Math.abs(n).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});

  function today() {
    return new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"});
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  function toast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(()=>t.classList.remove("show"),2800);
  }

  function saveDemoState() {
    try {
      localStorage.setItem(DEMO_STATE_KEY,JSON.stringify({balance,transactions}));
    } catch(e) {}
  }

  function restoreDemoState() {
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO_STATE_KEY)||"null");
      if(saved && Number.isFinite(saved.balance) && saved.balance>=0 && Array.isArray(saved.transactions)) {
        balance = saved.balance;
        transactions = saved.transactions.filter(t=>t && typeof t.name==="string" && Number.isFinite(t.amount) && typeof t.date==="string" && typeof t.ref==="string" && ["income","expense"].includes(t.type));
      }
    } catch(e) {
      balance = originalBalance;
      transactions = [...initialTransactions];
    }
  }

  function updateBalance() {
    $("mainBalance").textContent = hidden ? "₦ ••••••••" : fmt(balance);
    $("toggleBalance").textContent = hidden ? "Show balance  ◉" : "Hide balance  ◉";
    const from = $("fromAccountBalance");
    if(from) from.textContent = hidden ? "₦ ••••••••" : fmt(balance);
    saveDemoState();
  }

  function transactionHTML(t) {
    return `<div class="transaction"><div class="tx-icon">${t.icon||"↔"}</div><div class="tx-info"><b>${escapeHTML(t.name)}</b><small>${escapeHTML(t.detail)} · ${escapeHTML(t.date)}</small></div><div class="tx-amount ${t.amount>0?"credit":"debit"}">${t.amount>0?"+":"−"}${fmt(t.amount)}<small>${t.amount>0?"Money in":"Money out"}</small></div></div>`;
  }

  function renderTransactions() {
    $("recentList").innerHTML = transactions.slice(0,5).map(transactionHTML).join("");
    const q = ($("searchTransactions")?.value||"").toLowerCase();
    const type = $("filterType")?.value||"all";
    const filtered = transactions.filter(t=>(type==="all"||t.type===type)&&(t.name+" "+t.detail+" "+t.ref).toLowerCase().includes(q));
    $("allTransactions").innerHTML = filtered.map(t=>`<tr><td><b>${escapeHTML(t.name)}</b><br><small>${escapeHTML(t.detail)}</small></td><td>${escapeHTML(t.date)}</td><td>${escapeHTML(t.ref)}</td><td><span class="status-active">Completed</span></td><td class="right ${t.amount>0?"credit":"debit"}">${t.amount>0?"+":"−"}${fmt(t.amount)}</td></tr>`).join("") || '<tr><td colspan="5" class="empty">No matching transactions.</td></tr>';
  }

  function navigate(view) {
    document.querySelectorAll(".view").forEach(v=>v.classList.remove("active-view"));
    $("view-"+view).classList.add("active-view");
    document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
    const label = {overview:"Overview",transactions:"Transactions",transfer:"Transfer money",cards:"My cards",beneficiaries:"Beneficiaries",settings:"Settings",help:"Help & support"}[view];
    $("pageName").textContent = label;
    $("sidebar").classList.remove("open");
    window.scrollTo(0,0);
  }

  document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.view)));
  document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
  $("toggleBalance").addEventListener("click",()=>{hidden=!hidden;updateBalance();});
  $("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));

  function showModal(title,body,actions,callback) {
    $("modalContent").innerHTML = `<h2>${title}</h2><p>${body}</p><div class="modal-actions">${actions}</div>`;
    $("modal").classList.add("open");
    if(callback) callback();
  }

  function closeModal() {
    $("modal").classList.remove("open");
  }

  $("closeModal").addEventListener("click",closeModal);
  $("modal").addEventListener("click",e=>{if(e.target===$("modal"))closeModal();});


$("transferForm").addEventListener("submit", async e => {
 e.preventDefault();

 const name=$("recipient").value.trim();
 const bank=$("bank").value;
 const acct=$("accountNumber").value.trim();
 const amount=Number($("amount").value);
 const note=$("narration").value.trim();

 if(!name||!bank||!/^\d{10}$/.test(acct)||!Number.isFinite(amount)||amount<100){
  toast("Please check the transfer details.");
  return;
 }

 if(!currentUser){
  toast("Please sign in again.");
  return;
 }

 if(amount>balance){
  toast("Insufficient demo balance.");
  return;
 }

 const isSeanBank = bank === "Sean Bank";

 const reviewText = isSeanBank
  ? `Sean Bank internal demo transfer to ${escapeHTML(name)} · Account ending ${acct.slice(-4)}. No real money will be sent.`
  : `External bank simulation to ${escapeHTML(name)} at ${escapeHTML(bank)} · Account ending ${acct.slice(-4)}. Preview only: no funds will leave Sean Bank, no external account will be credited, and no recipient notification will be sent.`;

 showModal(
  "Review demo transfer",
  reviewText,
  `<div class="confirm-amount">${fmt(amount)}</div>
   <div class="modal-actions">
    <button class="secondary-btn" id="cancelTransfer">Cancel</button>
    <button class="primary-btn" id="confirmTransfer">
     ${isSeanBank ? "Confirm Sean Bank demo transfer" : "Run external bank simulation"}
    </button>
   </div>`,
  () => {
   $("cancelTransfer").onclick=closeModal;

   $("confirmTransfer").onclick=async()=>{
    const btn=$("confirmTransfer");
    btn.disabled=true;
    btn.textContent=isSeanBank ? "Processing demo transfer…" : "Running simulation…";

    if(!isSeanBank){
     closeModal();

     showModal(
      "External bank simulation complete",
      `<b>SIMULATION ONLY — NOT SENT</b>
       <p>Recipient: ${escapeHTML(name)}</p>
       <p>Bank: ${escapeHTML(bank)}</p>
       <p>Account ending: ${acct.slice(-4)}</p>
       <p>Amount requested: ${fmt(amount)}</p>
       <p>No money was transferred. No external account was credited. No SMS or recipient alert was sent. Your Sean Bank balance is unchanged.</p>`,
      '<button class="primary-btn" id="finishExternalSimulation">Done</button>',
      () => {
       $("finishExternalSimulation").onclick=()=>{
        closeModal();
        $("transferForm").reset();
        toast("External bank demo simulation finished. No funds were sent.");
       };
      }
     );
     return;
    }

    const {data,error}=await supabase.rpc(
     "send_demo_transfer",
     {
      recipient_account:acct,
      transfer_amount:amount,
      transfer_description:note||("Transfer to "+name)
     }
    );

    if(error){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(error.message||"Demo transfer could not be completed.");
     return;
    }

    const result=Array.isArray(data)?data[0]:data;

    if(result&&result.success===false){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(result.message||"Demo transfer was not completed.");
     return;
    }

    closeModal();
    $("transferForm").reset();
    await refreshCloudData();
    toast("Sean Bank demo transfer completed. No real money was sent.");
   };
  }
 );
});

$("transferForm").addEventListener("submit", async e => {
 e.preventDefault();

 const name=$("recipient").value.trim();
 const bank=$("bank").value;
 const acct=$("accountNumber").value.trim();
 const amount=Number($("amount").value);
 const note=$("narration").value.trim();

 if(!name||!bank||!/^\d{10}$/.test(acct)||!Number.isFinite(amount)||amount<100){
  toast("Please check the transfer details.");
  return;
 }

 if(!currentUser){
  toast("Please sign in again.");
  return;
 }

 if(amount>balance){
  toast("Insufficient demo balance.");
  return;
 }

 const isSeanBank = bank === "Sean Bank";

 const reviewText = isSeanBank
  ? `Sean Bank internal demo transfer to ${escapeHTML(name)} · Account ending ${acct.slice(-4)}. No real money will be sent.`
  : `External bank simulation to ${escapeHTML(name)} at ${escapeHTML(bank)} · Account ending ${acct.slice(-4)}. Preview only: no funds will leave Sean Bank, no external account will be credited, and no recipient notification will be sent.`;

 showModal(
  "Review demo transfer",
  reviewText,
  `<div class="confirm-amount">${fmt(amount)}</div>
   <div class="modal-actions">
    <button class="secondary-btn" id="cancelTransfer">Cancel</button>
    <button class="primary-btn" id="confirmTransfer">
     ${isSeanBank ? "Confirm Sean Bank demo transfer" : "Run external bank simulation"}
    </button>
   </div>`,
  () => {
   $("cancelTransfer").onclick=closeModal;

   $("confirmTransfer").onclick=async()=>{
    const btn=$("confirmTransfer");
    btn.disabled=true;
    btn.textContent=isSeanBank ? "Processing demo transfer…" : "Running simulation…";

    if(!isSeanBank){
     closeModal();

     showModal(
      "External bank simulation complete",
      `<b>SIMULATION ONLY — NOT SENT</b>
       <p>Recipient: ${escapeHTML(name)}</p>
       <p>Bank: ${escapeHTML(bank)}</p>
       <p>Account ending: ${acct.slice(-4)}</p>
       <p>Amount requested: ${fmt(amount)}</p>
       <p>No money was transferred. No external account was credited. No SMS or recipient alert was sent. Your Sean Bank balance is unchanged.</p>`,
      '<button class="primary-btn" id="finishExternalSimulation">Done</button>',
      () => {
       $("finishExternalSimulation").onclick=()=>{
        closeModal();
        $("transferForm").reset();
        toast("External bank demo simulation finished. No funds were sent.");
       };
      }
     );
     return;
    }

    const {data,error}=await supabase.rpc(
     "send_demo_transfer",
     {
      recipient_account:acct,
      transfer_amount:amount,
      transfer_description:note||("Transfer to "+name)
     }
    );

    if(error){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(error.message||"Demo transfer could not be completed.");
     return;
    }

    const result=Array.isArray(data)?data[0]:data;

    if(result&&result.success===false){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(result.message||"Demo transfer was not completed.");
     return;
    }

    closeModal();
    $("transferForm").reset();
    await refreshCloudData();
    toast("Sean Bank demo transfer completed. No real money was sent.");
   };
  }
 );
});


 e.preventDefault();

 const name=$("recipient").value.trim();
 const bank=$("bank").value;
 const acct=$("accountNumber").value.trim();
 const amount=Number($("amount").value);
 const note=$("narration").value.trim();

 if(!name||!bank||!/^\d{10}$/.test(acct)||!Number.isFinite(amount)||amount<100){
  toast("Please check the transfer details.");
  return;
 }

 if(!currentUser){
  toast("Please sign in again.");
  return;
 }

 if(amount>balance){
  toast("Insufficient demo balance.");
  return;
 }

 const isSeanBank = bank === "Sean Bank";

 const reviewText = isSeanBank
  ? `Sean Bank internal demo transfer to ${escapeHTML(name)} · Account ending ${acct.slice(-4)}. No real money will be sent.`
  : `External bank simulation to ${escapeHTML(name)} at ${escapeHTML(bank)} · Account ending ${acct.slice(-4)}. Preview only: no funds will leave Sean Bank, no external account will be credited, and no recipient notification will be sent.`;

 showModal(
  "Review demo transfer",
  reviewText,
  `<div class="confirm-amount">${fmt(amount)}</div>
   <div class="modal-actions">
    <button class="secondary-btn" id="cancelTransfer">Cancel</button>
    <button class="primary-btn" id="confirmTransfer">
     ${isSeanBank ? "Confirm Sean Bank demo transfer" : "Run external bank simulation"}
    </button>
   </div>`,
  () => {
   $("cancelTransfer").onclick=closeModal;

   $("confirmTransfer").onclick=async()=>{
    const btn=$("confirmTransfer");
    btn.disabled=true;
    btn.textContent=isSeanBank ? "Processing demo transfer…" : "Running simulation…";

    if(!isSeanBank){
     closeModal();

     showModal(
      "External bank simulation complete",
      `<b>SIMULATION ONLY — NOT SENT</b>
       <p>Recipient: ${escapeHTML(name)}</p>
       <p>Bank: ${escapeHTML(bank)}</p>
       <p>Account ending: ${acct.slice(-4)}</p>
       <p>Amount requested: ${fmt(amount)}</p>
       <p>No money was transferred. No external account was credited. No SMS or recipient alert was sent. Your Sean Bank balance is unchanged.</p>`,
      '<button class="primary-btn" id="finishExternalSimulation">Done</button>',
      () => {
       $("finishExternalSimulation").onclick=()=>{
        closeModal();
        $("transferForm").reset();
        toast("External bank demo simulation finished. No funds were sent.");
       };
      }
     );
     return;
    }

    const {data,error}=await supabase.rpc(
     "send_demo_transfer",
     {
      recipient_account:acct,
      transfer_amount:amount,
      transfer_description:note||("Transfer to "+name)
     }
    );

    if(error){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(error.message||"Demo transfer could not be completed.");
     return;
    }

    const result=Array.isArray(data)?data[0]:data;

    if(result&&result.success===false){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(result.message||"Demo transfer was not completed.");
     return;
    }

    closeModal();
    $("transferForm").reset();
    await refreshCloudData();
    toast("Sean Bank demo transfer completed. No real money was sent.");
   };
  }
 );
});

$("transferForm").addEventListener("submit", async e => {
 e.preventDefault();

 const name=$("recipient").value.trim();
 const bank=$("bank").value;
 const acct=$("accountNumber").value.trim();
 const amount=Number($("amount").value);
 const note=$("narration").value.trim();

 if(!name||!bank||!/^\d{10}$/.test(acct)||!Number.isFinite(amount)||amount<100){
  toast("Please check the transfer details.");
  return;
 }

 if(!currentUser){
  toast("Please sign in again.");
  return;
 }

 if(amount>balance){
  toast("Insufficient demo balance.");
  return;
 }

 const isSeanBank = bank === "Sean Bank";

 const reviewText = isSeanBank
  ? `Sean Bank internal demo transfer to ${escapeHTML(name)} · Account ending ${acct.slice(-4)}. No real money will be sent.`
  : `External bank simulation to ${escapeHTML(name)} at ${escapeHTML(bank)} · Account ending ${acct.slice(-4)}. Preview only: no funds will leave Sean Bank, no external account will be credited, and no recipient notification will be sent.`;

 showModal(
  "Review demo transfer",
  reviewText,
  `<div class="confirm-amount">${fmt(amount)}</div>
   <div class="modal-actions">
    <button class="secondary-btn" id="cancelTransfer">Cancel</button>
    <button class="primary-btn" id="confirmTransfer">
     ${isSeanBank ? "Confirm Sean Bank demo transfer" : "Run external bank simulation"}
    </button>
   </div>`,
  () => {
   $("cancelTransfer").onclick=closeModal;

   $("confirmTransfer").onclick=async()=>{
    const btn=$("confirmTransfer");
    btn.disabled=true;
    btn.textContent=isSeanBank ? "Processing demo transfer…" : "Running simulation…";

    if(!isSeanBank){
     closeModal();

     showModal(
      "External bank simulation complete",
      `<b>SIMULATION ONLY — NOT SENT</b>
       <p>Recipient: ${escapeHTML(name)}</p>
       <p>Bank: ${escapeHTML(bank)}</p>
       <p>Account ending: ${acct.slice(-4)}</p>
       <p>Amount requested: ${fmt(amount)}</p>
       <p>No money was transferred. No external account was credited. No SMS or recipient alert was sent. Your Sean Bank balance is unchanged.</p>`,
      '<button class="primary-btn" id="finishExternalSimulation">Done</button>',
      () => {
       $("finishExternalSimulation").onclick=()=>{
        closeModal();
        $("transferForm").reset();
        toast("External bank demo simulation finished. No funds were sent.");
       };
      }
     );
     return;
    }

    const {data,error}=await supabase.rpc(
     "send_demo_transfer",
     {
      recipient_account:acct,
      transfer_amount:amount,
      transfer_description:note||("Transfer to "+name)
     }
    );

    if(error){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(error.message||"Demo transfer could not be completed.");
     return;
    }

    const result=Array.isArray(data)?data[0]:data;

    if(result&&result.success===false){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(result.message||"Demo transfer was not completed.");
     return;
    }

    closeModal();
    $("transferForm").reset();
    await refreshCloudData();
    toast("Sean Bank demo transfer completed. No real money was sent.");
   };
  }
 );
});
  
$("transferForm").addEventListener("submit", async e => {
 e.preventDefault();

 const name=$("recipient").value.trim();
 const bank=$("bank").value;
 const acct=$("accountNumber").value.trim();
 const amount=Number($("amount").value);
 const note=$("narration").value.trim();

 if(!name||!bank||!/^\d{10}$/.test(acct)||!Number.isFinite(amount)||amount<100){
  toast("Please check the transfer details.");
  return;
 }

 if(!currentUser){
  toast("Please sign in again.");
  return;
 }

 if(amount>balance){
  toast("Insufficient demo balance.");
  return;
 }

 const isSeanBank = bank === "Sean Bank";

 const reviewText = isSeanBank
  ? `Sean Bank internal demo transfer to ${escapeHTML(name)} · Account ending ${acct.slice(-4)}. No real money will be sent.`
  : `External bank simulation to ${escapeHTML(name)} at ${escapeHTML(bank)} · Account ending ${acct.slice(-4)}. Preview only: no funds will leave Sean Bank, no external account will be credited, and no recipient notification will be sent.`;

 showModal(
  "Review demo transfer",
  reviewText,
  `<div class="confirm-amount">${fmt(amount)}</div>
   <div class="modal-actions">
    <button class="secondary-btn" id="cancelTransfer">Cancel</button>
    <button class="primary-btn" id="confirmTransfer">
     ${isSeanBank ? "Confirm Sean Bank demo transfer" : "Run external bank simulation"}
    </button>
   </div>`,
  () => {
   $("cancelTransfer").onclick=closeModal;

   $("confirmTransfer").onclick=async()=>{
    const btn=$("confirmTransfer");
    btn.disabled=true;
    btn.textContent=isSeanBank ? "Processing demo transfer…" : "Running simulation…";

    if(!isSeanBank){
     closeModal();

     showModal(
      "External bank simulation complete",
      `<b>SIMULATION ONLY — NOT SENT</b>
       <p>Recipient: ${escapeHTML(name)}</p>
       <p>Bank: ${escapeHTML(bank)}</p>
       <p>Account ending: ${acct.slice(-4)}</p>
       <p>Amount requested: ${fmt(amount)}</p>
       <p>No money was transferred. No external account was credited. No SMS or recipient alert was sent. Your Sean Bank balance is unchanged.</p>`,
      '<button class="primary-btn" id="finishExternalSimulation">Done</button>',
      () => {
       $("finishExternalSimulation").onclick=()=>{
        closeModal();
        $("transferForm").reset();
        toast("External bank demo simulation finished. No funds were sent.");
       };
      }
     );
     return;
    }

    const {data,error}=await supabase.rpc(
     "send_demo_transfer",
     {
      recipient_account:acct,
      transfer_amount:amount,
      transfer_description:note||("Transfer to "+name)
     }
    );

    if(error){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(error.message||"Demo transfer could not be completed.");
     return;
    }

    const result=Array.isArray(data)?data[0]:data;

    if(result&&result.success===false){
     btn.disabled=false;
     btn.textContent="Confirm Sean Bank demo transfer";
     toast(result.message||"Demo transfer was not completed.");
     return;
    }

    closeModal();
    $("transferForm").reset();
    await refreshCloudData();
    toast("Sean Bank demo transfer completed. No real money was sent.");
   };
  }
 );
});

    e.preventDefault();
    const name=$("recipient").value.trim();
    const bank=$("bank").value;
    const acct=$("accountNumber").value.trim();
    const amount=Number($("amount").value);
    const note=$("narration").value.trim();

    if(!name||!bank||!/^\d{10}$/.test(acct)||!Number.isFinite(amount)||amount<100) {
      toast("Please check the transfer details.");
      return;
    }
    if(!currentUser) {
      toast("Please sign in again.");
      return;
    }
    if(amount>balance) {
      toast("Insufficient demo balance.");
      return;
    }

    showModal("Review your demo transfer",
      `To: ${escapeHTML(name)} · ${escapeHTML(bank)} · Account ending ${acct.slice(-4)} · ${note?escapeHTML(note):"No description"}`,
      `<div class="confirm-amount">${fmt(amount)}</div><div class="modal-actions"><button class="secondary-btn" id="cancelTransfer">Cancel</button><button class="primary-btn" id="confirmTransfer">Confirm demo transfer</button></div>`,
      ()=>{
        $("cancelTransfer").onclick=closeModal;
        $("confirmTransfer").onclick=async()=>{
          const btn=$("confirmTransfer");
          btn.disabled=true;
          btn.textContent="Processing demo transfer…";
          const {data,error}=await supabase.rpc("send_demo_transfer",{
            recipient_account:acct,
            transfer_amount:amount,
            transfer_description:note||("Transfer to "+name)
          });
          if(error) {
            btn.disabled=false;
            btn.textContent="Confirm demo transfer";
            toast(error.message||"Demo transfer could not be completed.");
            return;
          }
          const result=Array.isArray(data)?data[0]:data;
          if(result&&result.success===false) {
            btn.disabled=false;
            btn.textContent="Confirm demo transfer";
            toast(result.message||"Demo transfer was not completed.");
            return;
          }
          closeModal();
          $("transferForm").reset();
          await refreshCloudData();
          toast("Demo transfer completed. No real money was sent.");
        };
      }
    );
  });

  document.querySelectorAll('[data-action="deposit"]').forEach(b=>b.addEventListener("click",()=>showModal(
    "Add demo money",
    "Choose an amount to add to your sample account. No real deposit will be made.",
    '<label for="depositAmount">AMOUNT (NGN)</label><input id="depositAmount" type="number" min="100" placeholder="e.g. 50000"><div class="modal-actions"><button class="secondary-btn" id="cancelDeposit">Cancel</button><button class="primary-btn" id="confirmDeposit">Add demo funds</button></div>',
    ()=>{
      $("cancelDeposit").onclick=closeModal;
      $("confirmDeposit").onclick=()=>{
        const n=Number($("depositAmount").value);
        if(!Number.isFinite(n)||n<100){toast("Enter at least ₦100.");return;}
        toast("Deposits are local sample actions in this demo.");
        closeModal();
      };
    }
  )));

  document.querySelectorAll('[data-action="withdraw"]').forEach(b=>b.addEventListener("click",()=>showModal(
    "Withdraw demo money",
    "Choose an amount to remove from your sample account. No real cash will be dispensed.",
    '<label for="withdrawAmount">AMOUNT (NGN)</label><input id="withdrawAmount" type="number" min="100" step="100" placeholder="e.g. 10000"><div class="modal-actions"><button class="secondary-btn" id="cancelWithdraw">Cancel</button><button class="primary-btn" id="confirmWithdraw">Confirm withdrawal</button></div>',
    ()=>{
      $("cancelWithdraw").onclick=closeModal;
      $("confirmWithdraw").onclick=()=>{
        const n=Number($("withdrawAmount").value);
        if(!Number.isFinite(n)||n<100){toast("Enter at least ₦100.");return;}
        if(n>balance){toast("Insufficient demo balance.");return;}
        toast("Withdrawals are local sample actions in this demo.");
        closeModal();
      };
    }
  )));

  $("searchTransactions").addEventListener("input",renderTransactions);
  $("filterType").addEventListener("change",renderTransactions);

  $("exportBtn").addEventListener("click",()=>{
    const rows=[["Description","Date","Reference","Type","Amount"],...transactions.map(t=>[t.name,t.date,t.ref,t.type,t.amount])];
    const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    a.download="sean-bank-demo-transactions.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Sample statement exported.");
  });

  $("freezeCard").addEventListener("click",()=>{
    cardFrozen=!cardFrozen;
    $("freezeCard").textContent=cardFrozen?"✓ Unfreeze demo card":"❄ Freeze demo card";
    $("freezeCard").classList.toggle("primary-btn",cardFrozen);
    toast(cardFrozen?"Demo card frozen.":"Demo card unfrozen.");
  });

  $("newCardBtn").addEventListener("click",()=>toast("Additional demo cards are not enabled in this sample."));

  const beneficiaries=[["Alex Morgan","•••• 2048","AM"],["Sarah Williams","•••• 9182","SW"],["Daniel James","•••• 6501","DJ"]];
  function renderBeneficiaries() {
    $("beneficiaryList").innerHTML=beneficiaries.map((b,i)=>`<div class="beneficiary"><div class="avatar">${b[2]}</div><div><b>${escapeHTML(b[0])}</b><small>Sean Bank · ${b[1]}</small></div><button data-send="${i}">Transfer →</button></div>`).join("");
    document.querySelectorAll("[data-send]").forEach(btn=>btn.onclick=()=>{
      navigate("transfer");
      $("recipient").value=beneficiaries[Number(btn.dataset.send)][0];
      $("bank").value="Sean Bank";
      $("accountNumber").value="0000000000";
      toast("Replace the sample account number with a registered demo account number.");
    });
  }

  $("addBeneficiary").addEventListener("click",()=>showModal(
    "Add a demo beneficiary",
    '<label for="benName">RECIPIENT NAME</label><input id="benName" placeholder="Full name"><label for="benAcct">ACCOUNT NUMBER</label><input id="benAcct" maxlength="10" placeholder="10 digits"><div class="modal-actions"><button class="secondary-btn" id="cancelBen">Cancel</button><button class="primary-btn" id="saveBen">Save beneficiary</button></div>',
    "",
    ()=>{
      $("cancelBen").onclick=closeModal;
      $("saveBen").onclick=()=>{
        const n=$("benName").value.trim(),a=$("benAcct").value.trim();
        if(!n||!/^\d{10}$/.test(a)){toast("Enter a name and a 10-digit demo account.");return;}
        beneficiaries.push([n,"•••• "+a.slice(-4),n.split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase()]);
        renderBeneficiaries();
        closeModal();
        toast("Demo beneficiary saved.");
      };
    }
  ));

  $("editProfile").addEventListener("click",()=>toast("Profile editing is not connected in this demo."));
  $("privacySwitch").addEventListener("change",e=>{hidden=e.target.checked;updateBalance();});
  $("resetData").addEventListener("click",()=>showModal(
    "Reset demo account?",
    "This restores the original sample display. Cloud account balances are not reset here.",
    '<button class="secondary-btn" id="noReset">Cancel</button><button class="primary-btn" id="yesReset">Reset display</button>',
    ()=>{
      $("noReset").onclick=closeModal;
      $("yesReset").onclick=()=>{
        hidden=false;
        updateBalance();
        renderTransactions();
        $("privacySwitch").checked=false;
        closeModal();
        toast("Display reset.");
      };
    }
  ));

  $("todayLabel").textContent=new Date().toLocaleDateString("en-GB",{weekday:"long",day:"2-digit",month:"long",year:"numeric"}).toUpperCase()+" · YOUR FINANCES AT A GLANCE";

  const initials=name=>String(name||"Demo User").trim().split(/\s+/).slice(0,2).map(part=>part[0]||"").join("").toUpperCase()||"DU";

  function updateProfile(user,account) {
    const name=account?.full_name||user?.user_metadata?.full_name||user?.email?.split("@")[0]||"Demo Customer";
    const email=user?.email||"";
    const tag=initials(name);
    const acct=account?.account_number||"•••• 0000";
    $("profileName").textContent=name;
    $("profileInitials").textContent=tag;
    $("topInitials").textContent=tag;
    $("settingsName").textContent=name;
    $("settingsEmail").textContent=email;
    $("settingsInitials").textContent=tag;
    $("cardHolderName").innerHTML=escapeHTML(name.toUpperCase())+"<small>CARD HOLDER</small>";
    $("displayAccountNumber").textContent=acct;
    $("fromAccountNumber").textContent="•••• "+String(acct).slice(-4);
  }

  async function refreshCloudData() {
    if(!currentUser)return;
    const {data:account,error:accountError}=await supabase.from("demo_accounts")
      .select("user_id,full_name,email,account_number,balance")
      .eq("user_id",currentUser.id).single();

    if(accountError||!account) {
      toast("Your demo account record is not available yet. Check email confirmation and account setup.");
      return;
    }

    currentAccount=account;
    balance=Number(account.balance)||0;
    updateProfile(currentUser,account);

    const {data:rows,error:txError}=await supabase.from("demo_transactions")
      .select("id,sender_id,recipient_id,amount,description,reference,transaction_type,created_at")
      .or(`sender_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`)
      .order("created_at",{ascending:false}).limit(100);

    if(!txError&&Array.isArray(rows)) {
      transactions=rows.map(t=>{
        const incoming=t.recipient_id===currentUser.id;
        const amount=Number(t.amount)||0;
        return {
          name:t.description||(incoming?"Demo transfer received":"Demo transfer sent"),
          detail:incoming?"Received · Sean Bank demo":"Sent · Sean Bank demo",
          date:new Date(t.created_at).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}),
          ref:t.reference||String(t.id),
          amount:incoming?amount:-amount,
          type:incoming?"income":"expense",
          icon:incoming?"↙":"↗"
        };
      });
    }

    updateBalance();
    renderTransactions();

    const {data:notices,error:noticeError}=await supabase.from("demo_notifications")
      .select("id,title,message,is_read,created_at")
      .eq("user_id",currentUser.id)
      .order("created_at",{ascending:false}).limit(20);

    if(!noticeError)window.seanDemoNotifications=notices||[];
  }

  function openNotifications() {
    const list=window.seanDemoNotifications||[];
    if(!list.length){toast("No new demo notifications.");return;}
    const unread=list.filter(n=>!n.is_read).length;
    showModal(
      "Demo notifications",
      `<p>${unread} unread notification(s)</p>`+list.map(n=>`<div class="help-item"><b>${escapeHTML(n.title||"Demo activity")}</b><p>${escapeHTML(n.message||"")}</p><small>${new Date(n.created_at).toLocaleString()}</small></div>`).join(""),
      '<button class="primary-btn" id="closeNotifications">Close</button>',
      ()=>{$("closeNotifications").onclick=closeModal;}
    );
    const ids=list.filter(n=>!n.is_read).map(n=>n.id);
    if(ids.length) {
      supabase.from("demo_notifications").update({is_read:true}).in("id",ids)
        .then(()=>{window.seanDemoNotifications=list.map(n=>({...n,is_read:true}));});
    }
  }

  const auth=$("authScreen");
  const app=$("appShell");

  async function showApp(user) {
    currentUser=user;
    auth.style.display="none";
    app.style.display="block";
    await refreshCloudData();
  }

  function showAuth() {
    currentUser=null;
    currentAccount=null;
    app.style.display="none";
    auth.style.display="flex";
    $("loginForm").hidden=false;
    $("registerForm").hidden=true;
    $("authTitle").textContent="Sign in to your account";
    $("authDescription").textContent="Access your Sean Bank demo dashboard.";
    $("authSwitch").innerHTML='New to Sean Bank? <button type="button" id="showRegister">Create an account</button>';
    $("loginError").textContent="";
    bindSwitch();
  }

  function bindSwitch() {
    const b=$("showRegister");
    if(b)b.onclick=()=>{
      $("loginForm").hidden=true;
      $("registerForm").hidden=false;
      $("authTitle").textContent="Create your account";
      $("authDescription").textContent="Create a sample account for the Sean Bank demo.";
      $("authSwitch").innerHTML='Already registered? <button type="button" id="showLogin">Sign in</button>';
      $("showLogin").onclick=showAuth;
    };
  }

  document.querySelectorAll("[data-toggle-password]").forEach(b=>b.addEventListener("click",()=>{
    const input=$(b.dataset.togglePassword);
    input.type=input.type==="password"?"text":"password";
    b.textContent=input.type==="password"?"Show":"Hide";
  }));$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;
  const err = $("loginError");
  const btn = $("loginForm").querySelector('button[type="submit"]');

  err.textContent = "Signing in…";
  if (btn) btn.disabled = true;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    currentUser = data.user;
    currentAccount = null;

    await refreshCloudData();

    if (!currentAccount) {
      throw new Error("Your demo account record is missing. Please check Supabase.");
    }

    err.textContent = "";
    auth.style.display = "none";
    app.style.display = "block";

  } catch (error) {
    console.error("Login error:", error);
    err.textContent = error.message || "Login failed.";
  } finally {
    if (btn) btn.disabled = false;
  }
});


  e.preventDefault();

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;
  const err = $("loginError");
  const btn = $("loginForm").querySelector('button[type="submit"]');

  err.textContent = "Signing in…";
  if (btn) btn.disabled = true;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (!data.user) {
      throw new Error("Login succeeded, but no user account was returned.");
    }

    await refreshCloudData();

    if (!currentAccount) {
      throw new Error(
        "Login succeeded, but your demo account record is missing in Supabase."
      );
    }

    err.textContent = "";
    auth.style.display = "none";
    app.style.display = "block";

  } catch (error) {
    console.error("Sean Bank login error:", error);
    err.textContent = error.message || "Login failed. Please try again.";
  } finally {
    if (btn) btn.disabled = false;
  }
});
  e.preventDefault();

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;
  const err = $("loginError");
  const btn = $("loginForm").querySelector('button[type="submit"]');

  err.textContent = "Signing in…";
  if (btn) btn.disabled = true;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (!data.user) {
      throw new Error("Login succeeded, but no user account was returned.");
    }

    await refreshCloudData();

    if (!currentAccount) {
      throw new Error(
        "Login succeeded, but your demo account record is missing in Supabase."
      );
    }

    err.textContent = "";
    auth.style.display = "none";
    app.style.display = "block";

  } catch (error) {
    console.error("Sean Bank login error:", error);
    err.textContent = error.message || "Login failed. Please try again.";
  } finally {
    if (btn) btn.disabled = false;
  }
});
  e.preventDefault();

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;
  const err = $("loginError");
  const btn = $("loginForm").querySelector('button[type="submit"]');

  err.textContent = "Signing in…";
  if (btn) btn.disabled = true;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (!data.user) {
      throw new Error("Login succeeded, but no user account was returned.");
    }

    await refreshCloudData();

    if (!currentAccount) {
      throw new Error(
        "Login succeeded, but your demo account record is missing in Supabase."
      );
    }

    err.textContent = "";
    auth.style.display = "none";
    app.style.display = "block";

  } catch (error) {
    console.error("Sean Bank login error:", error);
    err.textContent = error.message || "Login failed. Please try again.";
  } finally {
    if (btn) btn.disabled = false;
  }
});
    e.preventDefault();
    const email=$("loginEmail").value.trim().toLowerCase();
    const password=$("loginPassword").value;
    const err=$("loginError");
    err.textContent="Signing in…";
    const {data,error}=await supabase.auth.signInWithPassword({email,password});
    if(error){err.textContent=error.message;return;}
    err.textContent="";
    await showApp(data.user);
  });

  $("registerForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const name=$("registerName").value.trim();
    const email=$("registerEmail").value.trim().toLowerCase();
    const password=$("registerPassword").value;
    const err=$("registerError");
    if(name.length<2){err.textContent="Please enter your full name.";return;}
    if(password.length<8){err.textContent="Use at least 8 characters for your password.";return;}
    err.textContent="Creating your demo account…";
    const {data,error}=await supabase.auth.signUp({
      email,
      password,
      options:{data:{full_name:name}}
    });
    if(error){err.textContent=error.message;return;}
    if(data.session&&data.user) {
      err.textContent="";
      await showApp(data.user);
    } else {
      err.textContent="Check your email to confirm registration, then sign in.";
      $("loginEmail").value=email;
      $("loginPassword").value="";
      $("loginForm").hidden=false;
      $("registerForm").hidden=true;
    }
  });

  $("logoutBtn").addEventListener("click",async()=>{
    closeModal();
    await supabase.auth.signOut();
    showAuth();
    $("loginPassword").value="";
    toast("You have signed out of the demo account.");
  });

  $("notifyBtn").addEventListener("click",openNotifications);
  bindSwitch();

  supabase.auth.getSession().then(async({data})=>{
    if(data.session?.user)await showApp(data.session.user);
  });

  supabase.auth.onAuthStateChange((event,session)=>{
    if(event==="SIGNED_OUT") {
      currentUser=null;
      currentAccount=null;
      app.style.display="none";
      auth.style.display="flex";
    }
  });

  restoreDemoState();
  renderTransactions();
  renderBeneficiaries();
  updateBalance();
})();
