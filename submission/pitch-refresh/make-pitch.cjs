const pptxgen=require('pptxgenjs'),path=require('path');
const p=new pptxgen();p.layout='LAYOUT_WIDE';p.author='Pranay Suyash';p.title='Bol Ke Mangao';p.subject='Scaler × Wispr Flow prototype';p.lang='en-IN';p.theme={headFontFace:'Arial',bodyFontFace:'Arial',lang:'en-IN'};
const C={ink:'111827',black:'0B1019',white:'FFFFFF',pale:'F3F5F9',sub:'4F5968',muted:'86909D',line:'D9DFE8',blue:'275CF1',soft:'E5ECFF',night:'131F3B',blueLight:'AFC4FF'};const S=p.ShapeType;const photo=path.join(__dirname,'assets/kirana-cobalt-phone.png');
function txt(s,v,x,y,w,h,o={}){s.addText(v,{x,y,w,h,fontFace:'Arial',fontSize:16,margin:0,valign:'mid',color:C.ink,...o})}function hd(s,v,x,y,w,h,o={}){txt(s,v,x,y,w,h,{bold:true,fontSize:32,valign:'top',...o})}function cap(s,v,x,y,w,o={}){txt(s,v.toUpperCase(),x,y,w,.22,{fontSize:10,bold:true,charSpacing:.65,color:C.blue,...o})}function rect(s,x,y,w,h,fill){s.addShape(S.rect,{x,y,w,h,line:{color:fill,transparency:100},fill:{color:fill}})}function circle(s,x,y,d,fill){s.addShape(S.ellipse,{x,y,w:d,h:d,line:{color:fill,transparency:100},fill:{color:fill}})}function ln(s,x,y,w,h,col=C.line,width=1){s.addShape(S.line,{x,y,w,h,line:{color:col,width}})}function image(s, file, x, y, width, height) {
  const png = require('node:fs').readFileSync(file);
  const sourceRatio = png.readUInt32BE(16) / png.readUInt32BE(20);
  s.addImage({
    path: file, x, y, w: height * sourceRatio, h: height,
    sizing: {type: 'cover', w: width, h: height},
  });
}
function foot(s,n,dark=false){txt(s,'BOL KE MANGAO   /   SCALER × WISPR FLOW',.62,7.13,8,.18,{fontSize:8,bold:true,color:dark?'98A9C6':'7E8795'});txt(s,String(n).padStart(2,'0'),12.12,7.12,.55,.18,{fontSize:9,color:dark?'98A9C6':'7E8795',align:'right'})}function page(tag,title,n,sub){let s=p.addSlide();s.background={color:C.white};cap(s,tag,.64,.46,11);hd(s,title,.62,.96,12,.70);if(sub)txt(s,sub,.66,1.70,11.9,.40,{fontSize:15,color:C.sub});foot(s,n);return s}
let s=p.addSlide();s.background={color:C.black};image(s,photo,6.0,0,7.33,7.5);rect(s,0,0,6.10,7.5,C.black);cap(s,'Scaler × Wispr Flow  /  Pranay Suyash',.70,.70,5.0,{color:C.blueLight});hd(s,'BOL KE\nMANGAO',.66,1.67,5.3,1.95,{fontSize:52,color:C.white});rect(s,.70,4.02,.74,.10,C.blue);txt(s,'A voice-first draft for\nthe kirana counter.',.71,4.42,4.8,.92,{fontSize:22,color:'D9E1EF',valign:'top'});txt(s,'GENERATED CONCEPT IMAGE',6.35,7.15,4,.16,{fontSize:8,bold:true,color:C.white});foot(s,1,true);

s=p.addSlide();s.background={color:C.white};cap(s,'02 / Problem',.64,.48,10);hd(s,'The need arrives.\nThe counter doesn’t stop.',.62,.99,5.62,1.27,{fontSize:29});txt(s,'A shopkeeper notices stock is low while serving a customer. The pack and quantity have to survive the interruption.',.66,2.75,5.40,1.02,{fontSize:18,color:C.sub,valign:'top'});rect(s,.65,4.58,5.25,1.20,C.soft);cap(s,'Hypothesis',.92,4.80,4.3);txt(s,'Capture the need in the moment; review it later.',.92,5.15,4.63,.43,{fontSize:16,bold:true});
image(s,path.join(__dirname,'assets/reorder-notebook.png'),6.34,1.05,6.30,4.63);
cap(s,'Generated concept image',6.34,5.82,6.3);
txt(s,'Notice low stock  →  Serve the customer  →  Rebuild the order',6.34,6.18,6.30,.46,{fontSize:13,bold:true,color:C.ink});
foot(s,2);

s=page('03 / Product','A draft you can actually check.',3,'A reconstruction of the observed typed-transcript flow with fictional data.');
rect(s,.66,2.26,7.05,3.85,C.pale);rect(s,.85,2.44,6.66,.45,C.white);circle(s,1.06,2.57,.12,'CFD5DD');circle(s,1.26,2.57,.12,'CFD5DD');circle(s,1.46,2.57,.12,'CFD5DD');txt(s,'BOL KE MANGAO  /  RECONSTRUCTED UI',1.79,2.57,5.3,.16,{fontSize:9,bold:true,color:C.sub});
rect(s,1.09,3.18,6.14,2.52,C.white);cap(s,'Draft for Sharma ji',1.38,3.42,4.5);txt(s,'Chai',1.38,3.90,2.2,.38,{fontSize:19,bold:true});txt(s,'4 × 100 g',4.98,3.90,1.8,.38,{fontSize:18,bold:true,align:'right'});ln(s,1.37,4.45,5.47,0);txt(s,'Chai',1.38,4.69,2.1,.38,{fontSize:19,bold:true});txt(s,'2 × 500 g',4.98,4.69,1.8,.38,{fontSize:18,bold:true,align:'right'});txt(s,'Review on screen before saving. Nothing sent.',1.38,5.23,5.45,.25,{fontSize:11,color:C.sub});
cap(s,'Tested typed input',8.15,2.55,4.3);
txt(s,'Chai ke sau gram wale chaar packet aur paanch sau gram wale do packet likho',8.15,3.03,4.35,1.50,{fontSize:20,bold:true,valign:'top'});
txt(s,'The prototype produced the two draft rows shown here.',8.15,4.75,4.25,.75,{fontSize:16,color:C.sub,valign:'top'});
txt(s,'Editable reconstruction of the local app output.',.68,6.42,7,.25,{fontSize:11,color:C.sub});

s=p.addSlide();s.background={color:C.night};cap(s,'04 / Interaction',.65,.50,10,{color:C.blueLight});hd(s,'Ambiguity is a pause,\nnot a guess.',.62,1.06,11.5,1.14,{fontSize:34,color:C.white});txt(s,'“Chai teen kar do” could refer to either pack.',.66,2.40,10.8,.4,{fontSize:17,color:'CFD9ED'});
const cols=[{x:.67,tag:'CURRENT DRAFT',head:'100 g  ×  4\n500 g  ×  2',note:'Two possible matches',bg:'FFFFFF',fg:C.ink},{x:4.76,tag:'APP ASKS',head:'Which pack?',note:'No change until clarified',bg:C.blue,fg:C.white},{x:8.86,tag:'USER: 100 GRAM WALA',head:'100 g  ×  3\n500 g  ×  2',note:'Only the chosen row changes',bg:'FFFFFF',fg:C.ink}];for(const q of cols){rect(s,q.x,3.05,3.80,2.62,q.bg);cap(s,q.tag,q.x+.27,3.38,3.2,{color:q.fg});if(q.x===8.86){hd(s,'100 g  ×  3',q.x+.27,3.83,3.2,.42,{fontSize:23,color:C.blue});hd(s,'500 g  ×  2',q.x+.27,4.25,3.2,.42,{fontSize:23})}else{hd(s,q.head,q.x+.27,3.83,3.2,.98,{fontSize:23,color:q.fg})};txt(s,q.note,q.x+.27,5.13,3.22,.31,{fontSize:13,color:q.fg})}txt(s,'→',4.47,4.12,.29,.30,{color:C.white});txt(s,'→',8.57,4.12,.29,.30,{color:C.white});txt(s,'Illustrative example. The order stays in the browser. Save never sends a message, places an order or accepts payment.',.68,6.37,9.6,.24,{fontSize:11,color:'C5D1E6'});foot(s,4,true);

s=page('05 / Evidence','Working prototype. Open questions.',5,'Separate the tested behavior from the next claims that need evidence.');
rect(s,.66,2.36,6.0,3.85,C.pale);cap(s,'Observed in local tests',1.00,2.72,5.3);const a=['Typed order → save → reload','Ambiguous pack change waits for a choice','Local transcripts routed for review'];for(let i=0;i<3;i++){circle(s,1.01,3.22+i*.70,.27,C.blue);txt(s,'✓',1.01,3.24+i*.70,.27,.18,{fontSize:10,bold:true,align:'center',color:C.white});txt(s,a[i],1.52,3.18+i*.70,4.75,.36,{fontSize:16,bold:true})}
circle(s,1.01,5.46,.27,'D9DFE8');txt(s,'!',1.01,5.48,.27,.18,{fontSize:10,bold:true,align:'center',color:C.sub});txt(s,'Synthetic mic test garbled; a real shopkeeper and a physical device are untested',1.52,5.34,4.80,.50,{fontSize:15,bold:true,color:C.sub,valign:'top'});
cap(s,'Must still be demonstrated',7.33,2.72,4.8);hd(s,'Speech accuracy.',7.33,3.21,4.7,.42,{fontSize:23});hd(s,'Accuracy at noisy counters.',7.33,3.91,4.7,.42,{fontSize:23});hd(s,'Repeat use.',7.33,4.61,4.7,.42,{fontSize:23});txt(s,'The optional OpenAI path sends audio to OpenAI. Local recognition is experimental.',.70,6.43,11.5,.33,{fontSize:12,color:C.sub});

s=page('06 / Market','Big context, narrow wedge.',6,'Where the shops are, and what we have not measured.');
hd(s,'7.92 crore',.66,2.26,5.4,.78,{fontSize:44,color:C.blue});
txt(s,'unincorporated non-agricultural establishments in manufacturing, trade and other services in India (ASUSE 2025). This is context, not a count of kiranas or our addressable market.',.68,3.20,5.30,1.55,{fontSize:16,color:C.sub,valign:'top'});
rect(s,6.55,2.26,5.75,1.55,C.soft);cap(s,'Bottom-up scenario, not a forecast',6.82,2.50,5.2);
txt(s,'If 1 lakh shops paid ₹100 a month, annual revenue would be ₹12 crore. Shop count, adoption and price are unvalidated.',6.82,2.82,5.2,.85,{fontSize:14,bold:true,valign:'top'});
txt(s,'Initial serviceable market: owner-run Patna kiranas with a smartphone, frequent restocking and interest in speaking Hindi or Hinglish. Size still to be measured.',.68,5.05,11.7,.72,{fontSize:16,valign:'top'});
txt(s,'Source: Government of India, ASUSE 2025, pib.gov.in/PressReleasePage.aspx?PRID=2244457',.68,6.72,11.9,.20,{fontSize:9,color:C.muted});

s=p.addSlide();s.background={color:C.black};
cap(s,'07 / Commercial hypothesis',.65,.50,11,{color:C.blueLight});
hd(s,'Would a shop owner pay for fewer corrections?',.63,.98,11.8,.76,{fontSize:32,color:C.white});
cap(s,'Proposed price to test',.72,2.45,4,{color:C.blueLight});
hd(s,'₹100',.70,2.91,3.5,.85,{fontSize:48,color:C.white});
txt(s,'per shop per month',.72,3.88,3.9,.42,{color:'BEC9DD'});
txt(s,'Pricing hypothesis',.72,4.59,4,.42,{color:'BEC9DD'});
cap(s,'First customer',5.12,2.45,7,{color:C.blueLight});
hd(s,'Owner-run kiranas in Patna',5.12,2.92,7.5,.55,{fontSize:24,color:C.white});
txt(s,'Compare time and corrections against their current process. After repeat use, offer a paid continuation at the proposed price and record who accepts.',5.12,3.91,6.85,1.55,{fontSize:19,color:'BEC9DD',valign:'top'});
foot(s,7,true);

s=page('08 / Validation','What we need to learn next.',8,'Proposed pilot checks');
const rr=[['01','OBSERVE','Observe restocking at 5 shops.'],['02','TEST','Test 50 utterances for exact item, pack and quantity.'],['03','PILOT','Track unprompted return use over 14 days.']];for(let i=0;i<3;i++){let y=2.48+i*1.12;txt(s,rr[i][0],.70,y,.65,.5,{fontSize:24,bold:true,color:C.blue});cap(s,rr[i][1],1.70,y+.10,1.6);txt(s,rr[i][2],3.47,y+.04,8.50,.48,{fontSize:19,bold:true});ln(s,.69,y+.87,11.86,0)}rect(s,.70,6.22,11.9,.43,C.soft);txt(s,'RECORD COMPLETION, CORRECTIONS AND PAID OPT-INS.',.94,6.33,11.4,.18,{fontSize:10,bold:true,color:C.blue});

s=p.addSlide();s.background={color:C.blue};cap(s,'09 / Next milestone',.70,.64,10,{color:'CFDDFF'});hd(s,'The first draft\nshould be worth\ntrusting.',.67,1.41,11.7,2.1,{fontSize:45,color:C.white});txt(s,'Prove the item, pack and quantity with real shopkeepers, in their own setting.',.72,4.30,10.5,.75,{fontSize:21,color:'E5ECFF',valign:'top'});ln(s,.72,5.80,11.78,0,'92ACF7');txt(s,'BOL KE MANGAO',.72,6.05,8,.35,{fontSize:16,bold:true,color:C.white});foot(s,9,true);
p.writeFile({fileName:path.join(__dirname,'Bol-Ke-Mangao-Pitch-Professional.pptx')});
