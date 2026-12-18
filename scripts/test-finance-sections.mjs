import assert from 'node:assert/strict';
import { deleteFinanceGroup, deleteFinanceSection } from '../src/lib/financeSections.js';

const sample = {
  financeSections: [{ id: 'keep', name: 'Základní' }, { id: 'remove-me', name: 'Vedlejší' }],
  financeGroups: [
    { id: 'base-income', name: 'Příjmy', type: 'income', incomeGroupId: 'income-base', sectionId: 'keep' },
    { id: 'base-expense', name: 'Výdaje', type: 'expense', expenseGroupId: 'expense-base', sectionId: 'keep' },
    { id: 'extra-income', name: 'Další příjmy', type: 'income', incomeGroupId: 'income-extra', sectionId: 'remove-me' },
    { id: 'extra-expense', name: 'Další výdaje', type: 'expense', expenseGroupId: 'expense-extra', sectionId: 'remove-me' }
  ],
  financeGroupOrder: ['base-income', 'base-expense', 'extra-income', 'extra-expense'],
  customGroups: [
    { id: 'income-base', name: 'Příjmy', type: 'income' },
    { id: 'expense-base', name: 'Výdaje', type: 'expense' },
    { id: 'income-extra', name: 'Další příjmy', type: 'income' },
    { id: 'expense-extra', name: 'Další výdaje', type: 'expense' }
  ],
  deletedFinanceGroupIds: [],
  transactions: [
    { id: 't-income', title: 'Nájem', type: 'income', amount: 16000, group: 'income-extra' },
    { id: 't-expense', title: 'Telefon', type: 'expense', amount: 800, group: 'expense-extra' },
    { id: 't-keep', title: 'Výplata', type: 'income', amount: 54000, group: 'income-base' }
  ],
  loans: [{ id: 'loan-1', expenseGroupId: 'expense-extra', payment: 10000 }],
  properties: [{ id: 'property-1', incomeGroupId: 'income-extra' }],
  investments: [{ id: 'investment-1', contributionExpenseGroupId: 'expense-extra', incomeGroupId: 'income-extra' }]
};

const removed = deleteFinanceSection(sample, 'remove-me');
assert.deepEqual(removed.financeGroups.map(group => group.id), ['base-income', 'base-expense']);
assert.deepEqual(removed.financeSections.map(section => section.id), ['keep']);
assert.equal(removed.transactions.length, sample.transactions.length, 'all transactions must be preserved');
assert.equal(removed.transactions.find(item => item.id === 't-income').group, 'income-base');
assert.equal(removed.transactions.find(item => item.id === 't-expense').group, 'expense-base');
assert.equal(removed.transactions.find(item => item.id === 't-keep').amount, 54000);
assert.equal(removed.loans[0].expenseGroupId, 'expense-base');
assert.equal(removed.properties[0].incomeGroupId, 'income-base');
assert.equal(removed.investments[0].contributionExpenseGroupId, 'expense-base');
assert.equal(removed.investments[0].incomeGroupId, 'income-base');
assert.ok(removed.deletedFinanceGroupIds.includes('extra-income'));
assert.ok(removed.deletedFinanceGroupIds.includes('extra-expense'));
assert.ok(!removed.customGroups.some(group => group.id === 'income-extra' || group.id === 'expense-extra'));

// A section derived from cards must still be deletable without a saved section record.
const derived = deleteFinanceSection({
  financeGroups: sample.financeGroups.filter(group => group.sectionId === 'remove-me'),
  transactions: [],
  customGroups: [],
  financeGroupOrder: []
}, 'remove-me');
assert.equal(derived.financeGroups.length, 0);

// Removing the last card with populated data is refused rather than losing rows.
assert.throws(() => deleteFinanceSection({
  financeGroups: [{ id: 'only-income', type: 'income', incomeGroupId: 'only-income-items', sectionId: 'only' }],
  transactions: [{ id: 'keep-me', type: 'income', amount: 10, group: 'only-income-items' }]
}, 'only'), /poslední sekci s příjmy/);

// Removing an individual card moves rows to another card of the same type.
const cardRemoved = deleteFinanceGroup(sample, 'extra-expense');
assert.equal(cardRemoved.transactions.find(item => item.id === 't-expense').group, 'expense-base');
assert.equal(cardRemoved.transactions.length, sample.transactions.length);
assert.ok(cardRemoved.deletedFinanceGroupIds.includes('extra-expense'));

console.log('Finance section deletion tests passed.');
