import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hasUnsavedWork, formatDraftForRecovery} from '../public/draft-safety.js';

test('warns only for meaningful unsaved work, including other customer drafts', () => {
  const blank = {state:{rows:[],pending:null,saved:false},name:'',note:''};
  assert.equal(hasUnsavedWork(blank.state,[blank]), false);
  assert.equal(hasUnsavedWork({...blank.state,pending:{kind:'choose-pack'}},[blank]), true);
  assert.equal(hasUnsavedWork(blank.state,[blank,{...blank,name:'Anita'}]), true);
  assert.equal(hasUnsavedWork({rows:[{}],pending:null,saved:false},[blank]), true);
  assert.equal(hasUnsavedWork({rows:[{}],pending:null,saved:true},[blank]), false);
});

test('recovery text preserves customer details, items, and an unresolved clarification', () => {
  const text = formatDraftForRecovery({mode:'customer', name:'Anita', note:'Collect tomorrow', heard:'chai teen kar do', state:{rows:[{name:'chai',pack:100,quantity:4}],pending:{kind:'choose-pack'}}});
  assert.match(text, /Anita/);
  assert.match(text, /Collect tomorrow/);
  assert.match(text, /chai.*100 g.*4/);
  assert.match(text, /clarification.*pending/i);
  assert.match(text, /chai teen kar do/);
  assert.match(text, /nothing.*sent/i);
});
