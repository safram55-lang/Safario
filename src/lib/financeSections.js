const asArray = value => Array.isArray(value) ? value : [];
const idOf = value => String(value ?? '');

function groupDestination(group) {
  return group.type === 'income' ? group.incomeGroupId : group.expenseGroupId;
}

function linkedCategoryIds(groups) {
  return new Set(groups.flatMap(group => [group.incomeGroupId, group.expenseGroupId].filter(Boolean).map(idOf)));
}

/**
 * Removes a dashboard section without discarding its transactions.
 * Rows are moved to another existing card of the same type.
 * Sections rendered from financeGroups are supported even if they were
 * never persisted in data.financeSections.
 */
export function deleteFinanceSection(data, sectionId) {
  const sectionKey = idOf(sectionId);
  const groups = asArray(data.financeGroups);
  const savedSections = asArray(data.financeSections);
  const sectionGroups = groups.filter(group => idOf(group.sectionId || 'section-a') === sectionKey);
  const isSavedSection = savedSections.some(section => idOf(section.id) === sectionKey);

  if (!isSavedSection && sectionGroups.length === 0) {
    throw new Error('Sekci se nepodařilo najít. Obnov přehled a zkus to znovu.');
  }

  const removedGroupIds = new Set(sectionGroups.map(group => idOf(group.id)));
  const removedCategoryIds = linkedCategoryIds(sectionGroups);
  const remainingGroups = groups.filter(group => !removedGroupIds.has(idOf(group.id)));
  const incomeFallback = remainingGroups.find(group => group.type === 'income' && group.incomeGroupId)?.incomeGroupId || null;
  const expenseFallback = remainingGroups.find(group => group.type === 'expense' && group.expenseGroupId)?.expenseGroupId || null;
  const transactions = asArray(data.transactions);
  const affectedTransactions = transactions.filter(item => removedCategoryIds.has(idOf(item.group)));
  const loans = asArray(data.loans);
  const affectedLoans = loans.filter(loan => removedCategoryIds.has(idOf(loan.expenseGroupId)));

  if (affectedTransactions.some(item => item.type === 'income') && !incomeFallback) {
    throw new Error('Nelze odstranit poslední sekci s příjmy: nejprve vytvoř jinou kartu příjmů.');
  }
  if ((affectedTransactions.some(item => item.type !== 'income') || affectedLoans.length > 0) && !expenseFallback) {
    throw new Error('Nelze odstranit poslední sekci s výdaji: nejprve vytvoř jinou kartu výdajů.');
  }

  return {
    ...data,
    financeSections: savedSections.filter(section => idOf(section.id) !== sectionKey),
    financeGroups: remainingGroups,
    deletedFinanceGroupIds: [...new Set([
      ...asArray(data.deletedFinanceGroupIds).map(idOf),
      ...removedGroupIds
    ])],
    financeGroupOrder: asArray(data.financeGroupOrder).filter(groupId => !removedGroupIds.has(idOf(groupId))),
    customGroups: asArray(data.customGroups).filter(group => !removedCategoryIds.has(idOf(group.id))),
    transactions: transactions.map(item => {
      if (!removedCategoryIds.has(idOf(item.group))) return item;
      return { ...item, group: item.type === 'income' ? incomeFallback : expenseFallback };
    }),
    loans: loans.map(loan => removedCategoryIds.has(idOf(loan.expenseGroupId))
      ? { ...loan, expenseGroupId: expenseFallback }
      : loan)
  };
}

/** Remove one finance card while keeping all of its transaction history. */
export function deleteFinanceGroup(data, groupId) {
  const groupKey = idOf(groupId);
  const groups = asArray(data.financeGroups);
  const target = groups.find(group => idOf(group.id) === groupKey);
  if (!target) throw new Error('Finanční kartu se nepodařilo najít.');

  const remainingGroups = groups.filter(group => idOf(group.id) !== groupKey);
  const categoryIds = linkedCategoryIds([target]);
  const fallback = remainingGroups.find(group => group.type === target.type && groupDestination(group));
  const fallbackCategoryId = fallback ? groupDestination(fallback) : null;
  const transactions = asArray(data.transactions);
  const affectedTransactions = transactions.filter(item => categoryIds.has(idOf(item.group)));
  const loans = asArray(data.loans);
  const affectedLoans = target.type === 'expense'
    ? loans.filter(loan => categoryIds.has(idOf(loan.expenseGroupId)))
    : [];

  if ((affectedTransactions.length > 0 || affectedLoans.length > 0) && !fallbackCategoryId) {
    throw new Error(target.type === 'income'
      ? 'Nelze odstranit poslední kartu příjmů s položkami. Nejdříve vytvoř jinou kartu příjmů.'
      : 'Nelze odstranit poslední kartu výdajů s položkami. Nejdříve vytvoř jinou kartu výdajů.');
  }

  return {
    ...data,
    financeGroups: remainingGroups,
    deletedFinanceGroupIds: [...new Set([...asArray(data.deletedFinanceGroupIds).map(idOf), groupKey])],
    financeGroupOrder: asArray(data.financeGroupOrder).filter(id => idOf(id) !== groupKey),
    customGroups: asArray(data.customGroups).filter(group => !categoryIds.has(idOf(group.id))),
    transactions: transactions.map(item => categoryIds.has(idOf(item.group))
      ? { ...item, group: fallbackCategoryId }
      : item),
    loans: affectedLoans.length
      ? loans.map(loan => categoryIds.has(idOf(loan.expenseGroupId)) ? { ...loan, expenseGroupId: fallbackCategoryId } : loan)
      : loans
  };
}
