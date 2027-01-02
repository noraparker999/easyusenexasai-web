const $ = s => document.querySelector(s)
const menu = $('#menu')
menu.onclick = () => menu.setAttribute('aria-expanded', $('#nav').classList.toggle('open'))
$('#nav').onclick = () => { if ($('#nav').classList.contains('open')) menu.click() }
const dialog = $('dialog')
document.querySelectorAll('[data-demo]').forEach(button => button.onclick = () => dialog.showModal())
$('.close').onclick = () => dialog.close()
$('form').oninput = () => $('#feedback').replaceChildren()
$('form').onsubmit = event => {
  event.preventDefault()
  const {person,email,project} = Object.fromEntries(new FormData(event.target))
  if (!project.trim()) return $('#feedback').textContent = 'Please describe your project.'
  const link = document.createElement('a')
  link.href = 'mailto:hello@easyusenexasai.com?subject=Search%20demo&body=' + encodeURIComponent([person,email,project].join('\n'))
  link.textContent = 'Open email app ↗'
  $('#feedback').replaceChildren('Ready to review. Nothing sent yet. ',link)
}
function choices(selector,change) {
  const buttons = [...$(selector).querySelectorAll('button')]
  buttons.forEach((button,i) => button.onclick = () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button))
    change(i)
  })
  buttons[0].click()
}
if ($('#billing')) choices('#billing', annual => {
  document.querySelectorAll('[data-cost]').forEach(h => {
    const cost = Number(h.dataset.cost) * (annual ? .8 : 1)
    h.innerHTML = '$' + (annual && cost ? cost.toFixed(2) : cost) + ' <small>/ month</small><small>' +
      (cost ? annual ? '$' + (cost*12).toFixed(2) + ' billed annually' : 'Billed monthly' : 'Free access') + '</small>'
  })
})
if ($('#search')) {
  const catalog = [
    ['Studio Pro Headphones','Wireless noise-canceling headphones',249,0,'audio'],
    ['Air Buds S','True wireless earbuds with charging case',129,0,'buds'],
    ['Pulse Mini Speaker','Portable wireless Bluetooth speaker',79,0,'speaker'],
    ['Arc Mouse','Ergonomic wireless mouse',59,1],
    ['Slate Keyboard','Compact wireless mechanical keyboard',119,1],
    ['Trail Watch','GPS fitness watch with wireless sync',199,2],
    ['Duo Charging Pad','Fast wireless charging for two devices',45,3],
    ['Beam Desk Lamp','Adjustable lighting for focused work',65,1],
    ['Vista Monitor','27-inch display for a studio desk',319,1],
    ['Core Band','Lightweight fitness and sleep tracker',89,2],
    ['Loop Ring','Titanium fitness ring for activity tracking',219,2],
    ['Peak Pack','Water-resistant laptop backpack',99,3],
    ['Orbit Hub','USB-C dock with four ports',49,3],
    ['Echo One','USB microphone for studio recording',109,0],
    ['Lift Stand','Foldable aluminum laptop riser',39,1],
    ['Travel Case','Protective shell for headphones',29,3]
  ].map(([title,description,price,id,image],i)=>({id:i+1,title,description,price,category:['Audio','Office','Wearables','Accessories'][id],image:image||['audio','desk','wear','gear'][id]}))
  const query = $('#query'), sort = $('select'), filters = $('#filters'), hits = $('#hits')
  let category, tab = -1, response, request
  function distance(a,b) {
    let row = Array.from({length:b.length+1},(_,i)=>i)
    for (const x of a) {
      const next = [row[0]+1]
      for(let j=0;j<b.length;j++) next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+Number(x!==b[j])))
      row = next
    }
    return row[b.length]
  }
  function inspect() {
    $('#output').hidden = tab<0
    $('#output').textContent = tab<0 ? '' : JSON.stringify(tab ? request : response,null,2)
    document.querySelectorAll('.console button').forEach((b,i)=>b.setAttribute('aria-expanded',i===tab))
  }
  function render() {
    const start = performance.now()
    const terms = query.value.toLowerCase().match(/[a-z0-9]+/g) || []
    const results = []
    for(const item of catalog) {
      if(category!=='All' && category!==item.category) continue
      const words = (item.title+' '+item.description+' '+item.category).toLowerCase().match(/\w+/g)
      const matches = terms.map(term=>words.find(w=>w.includes(term)) ||
        words.find(w=>term.length>=4 && Math.abs(term.length-w.length)<=2 && distance(term,w)<=(term.length>=7?2:1)))
      if(matches.includes(undefined)) continue
      const score = matches.reduce((s,w,i)=>s+(w.includes(terms[i])?5:1)+(item.title.toLowerCase().includes(w)?2:0),0)
      results.push({item,score,matches})
    }
    results.sort((a,b)=>sort.selectedIndex ? (a.item.price-b.item.price)*(sort.selectedIndex===1?1:-1) : b.score-a.score)
    const ms = +(performance.now()-start).toFixed(2)
    request = {q:query.value,category,sort:sort.value}
    response = {total:results.length,time_ms:ms,items:results.map(r=>r.item)}
    $('#stats').innerHTML = results.length+' result'+(results.length===1?'':'s')+' <span>ϟ '+(ms||'&lt;1')+' ms</span>'
    hits.innerHTML = results.map(({item,matches})=>{
      const highlight = text=>text.replace(/\w+/g,w=>matches.includes(w.toLowerCase())?'<mark>'+w+'</mark>':w)
      return `<div class="hit"><img alt="" src="./_assets/${item.image}.svg"><div><b>${highlight(item.title)}</b><small>${highlight(item.description)}</small></div><b>$${item.price}</b></div>`
    }).join('') || '<p>No matching products. Try another word or select All.</p>'
    hits.scrollTop = 0
    inspect()
  }
  const facets = ['All',...new Set(catalog.map(p=>p.category))]
  filters.innerHTML = facets.map(f=>'<button>'+f+'</button>').join('')
  choices('#filters',i=>{ category=facets[i]; render() })
  query.oninput = sort.onchange = render
  $('#clear').onclick = ()=>{query.value=''; render(); query.focus()}
  document.querySelectorAll('.console button').forEach((b,i)=>b.onclick=()=>{tab=tab===i?-1:i; inspect()})
  document.querySelectorAll('#examples button').forEach(b=>b.onclick=()=>{
    query.value=b.textContent==='Show all'?'':b.textContent
    filters.firstChild.click()
    query.focus()
  })
  const snippets = [
`const query = new URLSearchParams({
  q: "wireless", category: "Audio"
});
const res = await fetch(\`\${baseUrl}/search?\${query}\`);
const { items } = await res.json();`,
`import requests

params = {"q": "wireless", "category": "Audio"}
res = requests.get(f"{base_url}/search", params=params)
items = res.json()["items"]`,
`curl -G "$BASE_URL/search" \\
  --data-urlencode "q=wireless" \\
  --data-urlencode "category=Audio"`]
  choices('#languages',i=>$('#snippet').textContent=snippets[i])
  $('#copy').onclick = async function(){
    try { await navigator.clipboard.writeText($('#snippet').textContent); this.textContent='Copied' }
    catch { window.getSelection().selectAllChildren($('#snippet')); this.textContent='Selected' }
    setTimeout(()=>this.textContent='Copy',1800)
  }
}
