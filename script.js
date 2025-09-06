
async function loadQuestions(){
  const resp = await fetch('questions.json');
  return await resp.json();
}
let data, flatList=[], idx=0, totalSeconds=120*60, timerInterval=null, answers={}, sectionOrder=[];
function flatten(data){
  const order = ['VARC','LRDI','QA'];
  sectionOrder = order;
  order.forEach(sec=>{
    data[sec].forEach(q=>{
      const copy = Object.assign({section:sec},q);
      flatList.push(copy);
    });
  });
}
function renderQuestion(i){
  const q = flatList[i];
  document.getElementById('sectionLabel').innerText = 'Section: ' + q.section;
  const area = document.getElementById('questionArea');
  area.innerHTML = '';
  const div = document.createElement('div');
  div.className='question';
  div.innerHTML = `<div><strong>Q${i+1}. (${q.section})</strong> ${q.q}</div>`;
  const opts = document.createElement('div');
  opts.className='options';
  q.options.forEach((op,oi)=>{
    const id = 'opt_'+i+'_'+oi;
    const checked = answers[q.id]===oi ? 'checked' : '';
    opts.innerHTML += `<label><input type="radio" name="q${i}" value="${oi}" ${checked}> ${op}</label>`;
  });
  div.appendChild(opts);
  area.appendChild(div);
}
function updateNavButtons(){
  document.getElementById('prevBtn').disabled = idx===0;
  document.getElementById('nextBtn').disabled = idx===flatList.length-1;
}
function startTimer(){
  const tEl = document.getElementById('timer');
  function tick(){
    totalSeconds--;
    if(totalSeconds<0){ clearInterval(timerInterval); submitTest(); return; }
    const mm = String(Math.floor(totalSeconds/60)).padStart(2,'0');
    const ss = String(totalSeconds%60).padStart(2,'0');
    tEl.innerText = mm+':'+ss;
  }
  timerInterval = setInterval(tick,1000);
  tick();
}
function saveAnswerForCurrent(){
  const q = flatList[idx];
  const radios = document.getElementsByName('q'+idx);
  for(const r of radios){
    if(r.checked){ answers[q.id]=parseInt(r.value); return; }
  }
  // if none checked, ensure not present
  if(answers[q.id]!==undefined) delete answers[q.id];
}
function submitTest(){
  // prevent double submit
  if(localStorage.getItem('cat_mock_attempted')) { alert('Attempt already recorded.'); return; }
  // save current answer
  saveAnswerForCurrent();
  // grading
  let correct=0, wrong=0, unattempted=0, score=0;
  flatList.forEach(q=>{
    const user = answers[q.id];
    if(user===undefined) { unattempted++; return; }
    if(user===q.a) { correct++; score+=3; } else { wrong++; score-=1; }
  });
  clearInterval(timerInterval);
  document.getElementById('testArea').style.display='none';
  document.getElementById('resultArea').style.display='block';
  document.getElementById('scoreBox').innerHTML = `<p>Name: ${localStorage.getItem('cat_mock_name')||'Unknown'}</p>
  <p>Correct: ${correct} | Wrong: ${wrong} | Unattempted: ${unattempted}</p>
  <h3>Score: ${score}</h3>`;
  // mark attempted
  localStorage.setItem('cat_mock_attempted', 'true');
  // store results
  const result = {name:localStorage.getItem('cat_mock_name')||'Unknown', correct, wrong, unattempted, score, answers, timestamp: new Date().toISOString()};
  localStorage.setItem('cat_mock_result', JSON.stringify(result));
}
function downloadResults(){
  const res = localStorage.getItem('cat_mock_result');
  const blob = new Blob([res||'{}'], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'cat_mock_result.json'; a.click();
  URL.revokeObjectURL(url);
}
document.getElementById('startBtn').addEventListener('click', async ()=>{
  if(localStorage.getItem('cat_mock_attempted')){ document.getElementById('intro').style.display='none'; document.getElementById('blockedArea').style.display='block'; return; }
  const name = document.getElementById('username').value.trim();
  if(!name){ alert('Enter your name to begin'); return; }
  localStorage.setItem('cat_mock_name', name);
  data = await loadQuestions();
  flatten(data);
  document.getElementById('intro').style.display='none';
  document.getElementById('testArea').style.display='block';
  renderQuestion(idx);
  updateNavButtons();
  startTimer();
});
document.getElementById('prevBtn').addEventListener('click', ()=>{
  saveAnswerForCurrent();
  if(idx>0){ idx--; renderQuestion(idx); updateNavButtons(); }
});
document.getElementById('nextBtn').addEventListener('click', ()=>{
  saveAnswerForCurrent();
  if(idx<flatList.length-1){ idx++; renderQuestion(idx); updateNavButtons(); }
});
document.getElementById('submitBtn').addEventListener('click', ()=>{
  if(!confirm('Submit test? This will lock this browser from retaking.')) return;
  saveAnswerForCurrent();
  submitTest();
});
document.getElementById('downloadBtn').addEventListener('click', downloadResults);

// on load: if already attempted, show blocked
window.addEventListener('load', ()=>{
  if(localStorage.getItem('cat_mock_attempted')){
    document.getElementById('intro').style.display='none';
    document.getElementById('blockedArea').style.display='block';
  }
});
