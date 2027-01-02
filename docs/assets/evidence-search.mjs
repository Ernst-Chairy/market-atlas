/* Local catalogue search only. Indexes the existing native bilingual labels,
   source URLs and filenames; never requests data, stores or transmits a query. */
export const normalize = text => String(text).normalize('NFKC').toLowerCase().trim();
export function matchesEvidence(entry, query, category='all'){
  const words=normalize(query).split(/\s+/u).filter(Boolean);
  return (category==='all'||entry.category===category)&&words.every(word=>normalize(entry.text).includes(word));
}
if(typeof document!=='undefined'){
  const root=document.getElementById('evidence-index');
  const tools=document.getElementById('evidence-search');
  if(root&&tools){
    const query=document.getElementById('evidence-query');
    const category=document.getElementById('evidence-category');
    const reset=document.getElementById('evidence-reset');
    const status=document.getElementById('evidence-count');
    const empty=document.getElementById('evidence-empty');
    const groups=[...root.querySelectorAll('.evidence-group')];
    const rows=groups.flatMap(group=>[...group.querySelectorAll('.evidence-row')].map(row=>({
      row,category:group.id.replace(/^evidence-/, ''),
      text:[row.dataset.evidenceKey,row.textContent,...[...row.querySelectorAll('[data-zh][data-en]')].flatMap(el=>[el.dataset.zh,el.dataset.en]),...[...row.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))].join(' '),
      downloads:row.querySelectorAll('[data-evidence-link="download"]').length
    })));
    const downloads=rows.reduce((sum,row)=>sum+row.downloads,0);
    function render(){
      const visible=rows.filter(entry=>matchesEvidence(entry,query.value,category.value));
      const set=new Set(visible);
      for(const entry of rows)entry.row.hidden=!set.has(entry);
      for(const group of groups)group.hidden=!group.querySelector('.evidence-row:not([hidden])');
      const files=visible.reduce((sum,row)=>sum+row.downloads,0);
      const zh=document.documentElement.lang.startsWith('zh');
      status.textContent=zh?('显示 '+visible.length+' / '+rows.length+' 项研究 · '+files+' / '+downloads+' 份数据'):('Showing '+visible.length+' / '+rows.length+' studies · '+files+' / '+downloads+' datasets');
      empty.hidden=visible.length!==0;
    }
    function clear(){query.value='';category.value='all';render()}
    query.addEventListener('input',render);query.addEventListener('search',render);
    category.addEventListener('change',render);reset.addEventListener('click',()=>{clear();query.focus()});
    document.addEventListener('market-language',render);
    // Existing chapter links must never point at a hidden group.
    const groupFor=href=>groups.find(g=>'#'+g.id===href);
    let handledHash=null;
    for(const link of root.querySelectorAll('.evidence-directory a'))link.addEventListener('click',()=>{
      const href=link.getAttribute('href');
      if(!groupFor(href))return;
      // The later browser hashchange from this native click must not clear
      // a new query typed immediately after the group became visible.
      handledHash=href===location.hash?null:href;
      clear();
    });
    addEventListener('hashchange',event=>{
      const href=new URL(event.newURL).hash;
      if(href===handledHash){handledHash=null;return}
      handledHash=null;
      if(groupFor(href)?.hidden)clear();
    });
    tools.hidden=false;render();
  }
}
