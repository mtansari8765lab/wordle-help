
const FREQ={e:12.7,a:8.2,r:7.5,i:7,o:7.5,t:9.1,n:6.7,s:6.3,l:4,c:2.8,u:2.8,d:4.3,p:1.9,m:2.4,h:6.1,g:2,b:1.5,f:2.2,y:2,w:2.4,k:.8,v:1,x:.2,z:.1,j:.2,q:.1};
function scoreWord(w){let seen=new Set(),s=0;for(const ch of w){s+=FREQ[ch]||0; if(!seen.has(ch)){s+=2;seen.add(ch)}} return s}
function buildConstraints(rows){
 const fixed=[null,null,null,null,null], notAt=[new Set(),new Set(),new Set(),new Set(),new Set()], min={}, max={}, conflicts=[];
 for(const row of rows){
  const posCount={}, grayLetters=new Set();
  row.forEach((t,i)=>{ if(!t.letter) return; const ch=t.letter.toLowerCase();
   if(t.state==='green'){ if(fixed[i]&&fixed[i]!==ch) conflicts.push('Two different green letters in position '+(i+1)+'.'); fixed[i]=ch; posCount[ch]=(posCount[ch]||0)+1; }
   else if(t.state==='yellow'){ notAt[i].add(ch); posCount[ch]=(posCount[ch]||0)+1; }
   else grayLetters.add(ch);
  });
  for(const ch of Object.keys(posCount)) min[ch]=Math.max(min[ch]||0,posCount[ch]);
  for(const ch of grayLetters){ const cap=posCount[ch]||0; max[ch]=Math.min(max[ch]===undefined?5:max[ch],cap); }
 }
 for(const ch of Object.keys(min)){ if(max[ch]!==undefined&&min[ch]>max[ch]) conflicts.push('Letter '+ch.toUpperCase()+' is marked both present and absent too many times.'); }
 fixed.forEach((ch,i)=>{ if(ch&&notAt[i].has(ch)) conflicts.push('Letter '+ch.toUpperCase()+' cannot be both green and yellow in position '+(i+1)+'.'); });
 return {fixed,notAt,min,max,conflicts};
}
function matches(word,c){
 for(let i=0;i<5;i++){ if(c.fixed[i]&&word[i]!==c.fixed[i]) return false; if(c.notAt[i].has(word[i])) return false; }
 const counts={}; for(const ch of word) counts[ch]=(counts[ch]||0)+1;
 for(const ch of Object.keys(c.min)){ if((counts[ch]||0)<c.min[ch]) return false; }
 for(const ch of Object.keys(c.max)){ if((counts[ch]||0)>c.max[ch]) return false; }
 return true;
}
function findCandidates(rows,words){ const c=buildConstraints(rows); if(c.conflicts.length) return {candidates:[],conflicts:c.conflicts,constraints:c}; const out=words.filter(w=>matches(w,c)).sort((a,b)=>scoreWord(b)-scoreWord(a)||a.localeCompare(b)); return {candidates:out,conflicts:[],constraints:c}; }
if(typeof module!=='undefined') module.exports={buildConstraints,matches,findCandidates,scoreWord};
if(typeof document!=='undefined'){
 const words=window.WORDLE_WORDS||[]; let rows=[Array.from({length:5},()=>({letter:'',state:'gray'}))]; let hintLevel=0;
 const rowsEl=document.getElementById('rows'), outEl=document.getElementById('results'), msgEl=document.getElementById('message'), hintEl=document.getElementById('hint');
 function render(){ rowsEl.innerHTML=''; rows.forEach((row,r)=>{ const div=document.createElement('div'); div.className='row'; div.setAttribute('aria-label','Guess row '+(r+1));
   row.forEach((t,i)=>{ const inp=document.createElement('input'); inp.className='tile state-'+t.state; inp.maxLength=1; inp.value=t.letter.toUpperCase(); inp.setAttribute('aria-label','Row '+(r+1)+' letter '+(i+1)+', state '+t.state+'. Click to change color.'); inp.addEventListener('input',()=>{ t.letter=inp.value.replace(/[^a-z]/gi,'').slice(-1).toLowerCase(); inp.value=t.letter.toUpperCase(); if(t.letter&&i<4) div.children[i+1].focus(); update(); }); inp.addEventListener('click',()=>{ if(!t.letter) return; t.state=t.state==='gray'?'yellow':t.state==='yellow'?'green':'gray'; render(); update(); }); inp.addEventListener('keydown',e=>{ if(e.key==='Backspace'&&!t.letter&&i>0) div.children[i-1].focus(); }); div.appendChild(inp); });
   if(rows.length>1){ const rm=document.createElement('button'); rm.className='secondary'; rm.textContent='Remove'; rm.onclick=()=>{rows.splice(r,1);render();update()}; div.appendChild(rm); }
   rowsEl.appendChild(div); }); }
 function update(){ const res=findCandidates(rows,words); if(res.conflicts.length){ msgEl.textContent=res.conflicts.join(' '); outEl.innerHTML=''; hintEl.textContent='Fix the conflicting colors, then the candidate list will update.'; return; }
  msgEl.textContent=res.candidates.length.toLocaleString()+' possible words match your clues. Showing the most useful first.'; outEl.innerHTML=res.candidates.slice(0,120).map(w=>'<span class="word">'+w.toUpperCase()+'</span>').join('')||'<p>No matches. Check repeated letters: a gray tile can mean “no more of this letter,” not always “letter absent.”</p>';
  window._lastCandidates=res.candidates; }
 document.getElementById('addRow').onclick=()=>{ if(rows.length<6){rows.push(Array.from({length:5},()=>({letter:'',state:'gray'})));render();update()} };
 document.getElementById('clear').onclick=()=>{ rows=[Array.from({length:5},()=>({letter:'',state:'gray'}))]; hintLevel=0; render(); update(); hintEl.textContent='Hints will appear here, one nudge at a time.'; };
 document.getElementById('copy').onclick=async()=>{ const list=(window._lastCandidates||[]).slice(0,120).join(', '); try{await navigator.clipboard.writeText(list); msgEl.textContent='Copied the visible candidate words.'}catch(e){msgEl.textContent=list} };
 document.getElementById('hintBtn').onclick=()=>{ const list=window._lastCandidates||[]; hintLevel++; if(!list.length){hintEl.textContent='No candidates yet. Add a full guess row and mark each tile color.';return;}
  if(hintLevel===1) hintEl.textContent='Nudge 1: '+list.length.toLocaleString()+' words still fit. Prefer a guess that tests new common letters instead of repeating known ones.';
  else if(hintLevel===2){ const letters={}; list.slice(0,300).forEach(w=>{[...new Set(w)].forEach(ch=>letters[ch]=(letters[ch]||0)+1)}); const top=Object.entries(letters).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0].toUpperCase()).join(', '); hintEl.textContent='Nudge 2: the most useful untested letters among likely matches are '+top+'.'; }
  else hintEl.textContent='Nudge 3: a strong next test word from the current matches is '+list[0].toUpperCase()+'. It is a suggestion, not a revealed answer.'; };
 render(); update();
}
