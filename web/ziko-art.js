// Four original racers, animated at the joints. The same poses work at portrait and track scale.
const art=(()=>{
 const ink='#152343',colors=['#ffcf32','#ff7f99','#54e1a1','#a698ff']
 const star='M113 34 Q123 11 138 34 L171 86 L225 92 Q249 94 233 117 L195 161 L203 214 Q208 239 183 229 L127 207 L75 231 Q49 242 53 214 L59 158 L20 121 Q0 101 26 95 L80 83Z'
 function face(i,mood){
  const closed=['happy','win'].includes(mood),oops=mood==='oops'
  const eye=(x,y)=>'<g transform="translate('+x+' '+y+')">'+(closed?'<path d="M-12 3 Q0 -16 12 2" fill="none"/>':oops?'<path d="M-10 -8L8 0L-10 8" fill="none"/>':'<g class="blink"><ellipse fill="'+ink+'" rx="9" ry="16" stroke="none"/><circle cx="3" cy="-8" r="3" fill="white" stroke="none"/></g>')+'</g>'
  return '<g transform="translate('+(i===2?6:0)+' '+(i===0?0:1)+')"><g fill="#fd526c" stroke="none"><ellipse cx="93" cy="149" rx="13" ry="7"/><ellipse cx="201" cy="144" rx="11" ry="7"/></g>'+eye(114,126)+eye(181,122)+
    (oops?'<ellipse cx="148" cy="161" rx="11" ry="13" fill="#7e274e"/>':i===3&&!closed?'<path d="M124 151Q133 166 146 150Q156 164 171 149" fill="none"/>':'<path d="M122 151Q146 157 177 146C168 193 130 195 122 151Z" fill="'+ink+'"/><path d="M134 171Q148 160 163 169Q150 189 134 171Z" fill="#ff6677" stroke="none"/><path d="M127 154Q146 159 172 151L166 160Q150 165 132 161Z" fill="white" stroke="none"/>')+'</g>'
 }
 function head(i){
  if(i===0)return '<path d="M65 86Q20 53 3 68L19 83L-10 95Q20 107 62 99" fill="#ff5059"/><path d="'+star+'" fill="'+colors[i]+'"/><path fill="#ffa12f" stroke="none" d="M37 128L65 155L58 221L75 196L130 187L197 218L189 158L227 117L178 152L171 186L128 174L82 197L84 152Z"/><path d="M67 90Q127 65 187 83L181 63Q127 42 78 67Z" fill="#ff5162"/><path d="M83 76Q134 55 181 73" stroke="white" stroke-width="4" fill="none"/><path fill="none" d="M35 108L69 102" stroke="#fff688"/>'
  if(i===1)return '<path fill="#ff7f99" d="M37 170Q-2 144 31 105Q17 62 65 62Q79 23 121 45Q155 10 183 55Q236 50 227 94Q259 119 233 152Q241 204 196 204Q158 242 119 212Q68 237 60 202Q22 207 37 170Z"/><path fill="none" d="M54 85L86 71L100 82M115 66L146 54" stroke="#ffd6c9"/><path d="M80 62Q106 -5 176 48L193 78Q139 55 80 62Z" fill="#11c3cf"/><path fill="#fffdf2" d="M84 68Q166 53 213 80Q188 96 113 83Z"/>'
  if(i===2)return '<path d="M53 206L3 215L20 180L0 150L23 131L11 93L48 87L48 46L81 57L100 11L132 42" fill="#ffab2d"/><path d="M38 138Q33 36 134 36Q215 31 213 112Q248 126 231 171Q215 212 146 219Q36 231 38 138Z" fill="#54e1a1"/><path d="M74 185Q131 206 217 181Q190 213 137 214Q91 214 74 185" fill="#ffefa2" stroke="none"/><path d="M69 99L84 82M54 120L67 116M85 64L104 54" stroke="#16bda6" stroke-width="9"/><path d="M135 80Q159 68 185 81" fill="none"/>'
  return '<path d="M48 100L39 35Q39 19 58 29L107 60Q138 52 171 62L210 26Q225 17 225 35L222 109Q258 206 151 218Q44 231 33 156Q29 122 48 100Z" fill="#ad9bff"/><path d="M61 72L56 46L86 65M192 68L213 43L208 82" fill="#ff81a6" stroke="none"/><path fill="none" d="M57 126Q58 59 134 48Q219 38 229 114" stroke-width="14"/><rect x="217" y="99" width="27" height="65" rx="12" fill="#54e1a1"/><rect x="23" y="103" width="49" height="70" rx="20" fill="#54e1a1"/><path d="M54 116L37 140H49L41 157L61 134L49 133Z" fill="'+ink+'" stroke="none"/><path d="M96 157L71 159M100 166L80 176M208 156L227 157M208 165L224 175" stroke-width="4"/>'
 }
 function shoe(j){
  return '<g class="zleg zleg'+j+'"><path d="M'+(j?145:107)+' 187Q'+(j?149:95)+' 215 '+(j?161:89)+' 245" fill="none" stroke-width="17"/><g transform="translate('+(j?150:75)+' 237)"><path d="M-3 24L-3 1Q12 -8 27 -3L32 4Q63 -3 64 21L58 31H7Z" fill="#ff505f"/><path d="M-5 18L65 16V30H-5Z" fill="#fffdf1"/><path d="M27 5L33 12M38 4L44 10" stroke="white" stroke-width="4"/></g></g>'
 }
 function arm(j){
  return '<g class="zarm zarm'+j+'"><path fill="none" stroke-width="16" d="'+(j?'M184 164Q227 177 243 136':'M73 151Q31 144 21 181')+'"/><g transform="translate('+(j?'244 130':'18 185')+')"><path fill="#fffced" d="M-16 9Q-29 -1 -20 -15Q-12 -26 1 -21Q16 -25 20 -9Q31 -5 20 10Q9 24 -10 17Z"/><path stroke-width="4" fill="none" d="M20 -7Q5 -13 6 0L13 4"/></g></g>'
 }
 function runner(i,mood='idle',cls=''){
  return '<svg class="buddy '+mood+' c'+i+' '+cls+'" aria-hidden="true" viewBox="-46 -12 362 316"><ellipse cx="131" cy="280" rx="103" ry="11" fill="'+ink+'" opacity=".18"/><g class="zbody" fill="'+ink+'" stroke="'+ink+'" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">'+shoe(0)+shoe(1)+arm(1)+'<g class="zhead">'+head(i)+face(i,mood)+'</g>'+arm(0)+'</g></svg>'
 }
 const icons={
  volume:'M3 10H7L12 5V19L7 14H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18',
  mute:'M3 10H7L12 5V19L7 14H3ZM16 9L22 15M22 9L16 15',
  back:'M4 12H21M14 5L21 12L14 19',
  left:'M21 12H3M10 5L3 12L10 19',
  help:'M21 12A9 9 0 1 0 3 12A9 9 0 1 0 21 12M9 9Q9 6 12 6Q15 6 15 9Q15 11 12 12V13M12 17H12.01',
  star:'M12 2L15 9L22 10L17 15L18 22L12 18L5 22L6 15L2 10L9 9Z',
  group:'M15 9A4 4 0 1 1 7 9A4 4 0 1 1 15 9M2 21Q3 15 11 15Q18 15 19 21M18 5Q23 9 18 13M20 16Q23 18 23 21',
  hint:'M8 18V16C-3 2 26 -3 16 16V18ZM10 22H14',
  close:'M5 5L19 19M19 5L5 19',
  yes:'M3 12L10 19L22 5'
 }
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="zi"><path d="'+icons[k]+'" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 return {runner,icon,colors}
})()
