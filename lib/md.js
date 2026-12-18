(function(root){
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function inl(s){
  s=esc(s);
  s=s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,'<img src="$2" alt="$1" loading="lazy">');
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,function(m,t,u){return '<a href="'+u+'"'+(/^https?:/.test(u)?' rel="noopener" target="_blank"':'')+'>'+t+'</a>';});
  return s.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*/g,'$1<em>$2</em>').replace(/`([^`]+)`/g,'<code>$1</code>');
}
function md(src){
  var out=[],L=String(src).replace(/\r/g,'').split('\n'),i=0,m,LI=/^(-|\d+\.)\s+/;
  while(i<L.length){
    var l=L[i];
    if(!l.trim()){i++;continue;}
    if(m=l.match(/^(#{2,4})\s+(.*)/)){out.push('<h'+m[1].length+'>'+inl(m[2])+'</h'+m[1].length+'>');i++;continue;}
    if(/^---+$/.test(l)){out.push('<hr>');i++;continue;}
    if(/^>/.test(l)){var q=[];while(i<L.length&&/^>/.test(L[i]))q.push(L[i++].replace(/^>\s?/,''));out.push('<blockquote>'+inl(q.join(' '))+'</blockquote>');continue;}
    if(LI.test(l)){var ol=/^\d/.test(l),it=[];while(i<L.length&&LI.test(L[i]))it.push('<li>'+inl(L[i++].replace(LI,''))+'</li>');out.push((ol?'<ol>':'<ul>')+it.join('')+(ol?'</ol>':'</ul>'));continue;}
    var p=[L[i++]];while(i<L.length&&L[i].trim()&&!/^(#{2,4}\s|-\s|\d+\.\s|>|---+$)/.test(L[i]))p.push(L[i++]);
    out.push('<p>'+inl(p.join(' '))+'</p>');
  }
  return out.join('\n');
}
function front(raw){
  var m=String(raw).replace(/\r/g,'').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/),d={};
  if(!m)return{data:d,body:raw};
  m[1].split('\n').forEach(function(l){var k=l.match(/^(\w+):\s*(.*)$/);if(k)d[k[1]]=k[2].replace(/^["']|["']$/g,'');});
  return{data:d,body:m[2]};
}
var api={md:md,front:front,esc:esc};
if(typeof module!=='undefined')module.exports=api;else root.MD=api;
})(this);
