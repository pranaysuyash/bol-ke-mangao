import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCustomerDetails, readCustomerOrders, serializeCustomerOrders } from '../public/customer-orders.js';
const legacy = JSON.stringify({ id: 'customer-draft', rows: [{id:'chai-100',name:'chai',pack:100,unit:'g',quantity:2}], name:'Anita', note:'Tomorrow' });
test('migrates legacy once, preserves details and stores separate customers', () => {
  const orders = readCustomerOrders(null, legacy);
  assert.equal(orders[0].name, 'Anita');
  const second = {...orders[0], uid:'second', name:'Ravi', note:'Evening'};
  const saved = serializeCustomerOrders([...orders, second]);
  const reloaded = readCustomerOrders(saved, legacy);
  assert.deepEqual(reloaded.map(x => x.name), ['Anita', 'Ravi']);
  assert.equal(reloaded[0].state.rows[0].quantity, 2);
  assert.equal(readCustomerOrders('[]', legacy).length, 0);
});
test('invalid collection or duplicate ids cannot be silently overwritten', () => {
  assert.throws(() => readCustomerOrders('{', legacy));
  const record = readCustomerOrders(null, legacy)[0];
  assert.throws(() => readCustomerOrders(serializeCustomerOrders([record,record]), legacy));
});
test('explicit customer details in Hindi or Hinglish preserve spoken text', () => {
  assert.deepEqual(parseCustomerDetails('customer ka naam Anita'), {field:'name',value:'Anita'});
  assert.deepEqual(parseCustomerDetails('ग्राहक का नाम अनीता।'), {field:'name',value:'अनीता'});
  assert.deepEqual(parseCustomerDetails('नोट कल सुबह लेना है।'), {field:'note',value:'कल सुबह लेना है।'});
  assert.deepEqual(parseCustomerDetails('note kal subah lena hai'), {field:'note',value:'kal subah lena hai'});
  assert.equal(parseCustomerDetails('chai 100 gram ke do packet'), null);
  assert.deepEqual(parseCustomerDetails('name ' + 'x'.repeat(81)), {error:true});
});

test('extracts a single explicit customer command from surrounding sentences', () => {
  assert.deepEqual(parseCustomerDetails('ठीक है। ग्राहक का नाम अनीता। अच्छा।'), {field:'name',value:'अनीता'});
  assert.deepEqual(parseCustomerDetails('हाँ, अच्छा। नोट कल सुबह लेना है। ठीक है।'), {field:'note',value:'कल सुबह लेना है।'});
  assert.deepEqual(parseCustomerDetails('Okay. Customer ka naam Ravi. Thank you.'), {field:'name',value:'Ravi'});
});
test('rejects multiple commands and unbounded background speech rather than guessing', () => {
  assert.deepEqual(parseCustomerDetails('ग्राहक का नाम अनीता। ग्राहक का नाम रवि।'), {error:true});
  assert.deepEqual(parseCustomerDetails('customer ka naam Anita. note kal lena hai.'), {error:true});
  assert.deepEqual(parseCustomerDetails('ठीक है ग्राहक का नाम अनीता और कुछ सामान चाहिए'), {error:true});
  assert.deepEqual(parseCustomerDetails('hello note kal subah lena hai aur kuch bhi'), {error:true});
  assert.deepEqual(parseCustomerDetails('note kal subah lena hai aur chai 100 gram 4 packet'), {error:true});
  assert.deepEqual(parseCustomerDetails('नोट कल सुबह आना और चाय के चार पैकेट लिखो'), {error:true});
  assert.deepEqual(parseCustomerDetails('note kal subah aur 3 packet namak'), {error:true});
  assert.deepEqual(parseCustomerDetails('नोट तीन पैकेट नमक चाहिए'), {error:true});
  assert.equal(parseCustomerDetails('do not add chai.'), null);
  assert.equal(parseCustomerDetails('do not save.'), null);
});

test('excludes trailing speech separated by a comma', () => {
  assert.deepEqual(parseCustomerDetails('ठीक है, ग्राहक का नाम अनीता, धन्यवाद।'), {field:'name',value:'अनीता'});
  assert.deepEqual(parseCustomerDetails('हाँ, नोट कल सुबह लेना है, धन्यवाद।'), {field:'note',value:'कल सुबह लेना है'});
  assert.deepEqual(parseCustomerDetails('नोट कल आना, पैसे लाना।'), {error:true});
});
