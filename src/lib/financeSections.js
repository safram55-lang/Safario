const asArray = value => Array.isArray(value) ? value : [];
const idOf = value => String(value ?? '');

function groupDestination(group) {
  return group.type === 'income' ? group.incomeGroupId : group.expenseGroupId;
}

function removeFinanceGroups(data, removedGroups, sectionId = null) {
  const groups = asArray(data.financeGroups);
  const removedGroupIds = new Set(removedGroups.map(group => idOf(group.id)));
  const removedCategoryIds = new Set(
    removedGroups.flatMap(group => [group.incomeGroupId, group.expenseGroupId].filter(Boolean).map(idOf))
  );
  const remainingGroups = groups.filter(group => !removedGroupIds.has(idOf(group.id)));
  const incomeFallback = remainingGroups.find(group => group.type === 'income' && group.incomeGroupId)?.incomeGroupId || null;
  const expenseFallback = remainingGroups.find(group => group.type === 'expense' && group.expenseGroupId)?.expenseGroupId || null;
  const fallbackByCategory = new Map();

  for (const group of removedGroups) {
    if (group.incomeGroupId) fallbackByCategory.set(idOf(group.incomeGroupId), incomeFallback);
    if (group.expenseGroupId) fallbackByCategory.set(idOf(group.expenseGroupId), expenseFallback);
  }

  const collections = ['properties', 'loans', 'investments', 'cars'];
  const hasRemovedReference = value => value !== null && value !== undefined && removedCategoryIds.has(idOf(value));
  const references = [
    ...asArray(data.transactions).map(item => item.group),
    ...collections.flatMap(key => asArray(data[key]).flatMap(item =>
      Object.entries(item).filter(([field]) => field === 'group' || field.toLowerCase().endsWith('groupid')).map(([, value]) => value)
    ))
  ];

  const removedIncomeIds = new Set(removedGroups.map(group => group.incomeGroupId).filter(Boolean).map(idOf));
  const removedExpenseIds = new Set(removedGroups.map(group => group.expenseGroupId).filter(Boolean).map(idOf));
  if (references.some(value => removedIncomeIds.has(idOf(value))) && !incomeFallback) {
    throw new Error('Nelze odstranit poslední sekci s příjmy: nejprve vytvoř jinou kartu příjmů.');
  }
  if (references.some(value => removedExpenseIds.has(idOf(value))) && !expenseFallback) {
    throw new Error('Nelze odstranit poslední sekci s výdaji: nejprve vytvoř jinou kartu výdajů.');
  }

  const remapReferences = items => asArray(items).map(item => {
    const next = { ...item };
    for (const [field, value] of Object.entries(next)) {
      if ((field === 'group' || field.toLowerCase().endsWith('groupid')) && fallbackByCategory.has(idOf(value))) {
        next[field] = fallbackByCategory.get(idOf(value));
      }
    }
    return next;
  });

  return {
    ...data,
    financeSections: sectionId === null
      ? asArray(data.financeSections)
      : asArray(data.financeSections).filter(section => idOf(section.id) !== idOf(sectionId)),
    financeGroups: remainingGroups,
    deletedFinanceGroupIds: [...new Set([...asArray(data.deletedFinanceGroupIds).map(idOf), ...removedGroupIds])],
    financeGroupOrder: asArray(data.financeGroupOrder).filter(groupId => !removedGroupIds.has(idOf(groupId))),
    customGroups: asArray(data.customGroups).filter(group => !removedCategoryIds.has(idOf(group.id))),
    transactions: remapReferences(data.transactions),
    properties: remapReferences(data.properties),
    loans: remapReferences(data.loans),
    investments: remapReferences(data.investments),
    cars: remapReferences(data.cars)
  };
}

/**
 * Removes a dashboard section without discarding its transactions.
 * Rows and linked records are moved to another existing card of the same type.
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

  return removeFinanceGroups(data, sectionGroups, sectionKey);
}

/** Remove one finance card while keeping all of its linked data. */
export function deleteFinanceGroup(data, groupId) {
  const groupKey = idOf(groupId);
  const target = asArray(data.financeGroups).find(group => idOf(group.id) === groupKey);
  if (!target) throw new Error('Finanční kartu se nepodařilo najít.');
  const remainingGroups = asArray(data.financeGroups).filter(group => idOf(group.id) !== groupKey);
  const removedCategoryIds = new Set([target.incomeGroupId, target.expenseGroupId].filter(Boolean).map(idOf));
  const fallback = remainingGroups.find(group => group.type === target.type && groupDestination(group));
  const fallbackCategoryId = fallback ? groupDestination(fallback) : null;
  const references = [
    ...asArray(data.transactions).map(item => item.group),
    ...['properties', 'loans', 'investments', 'cars'].flatMap(key => asArray(data[key]).flatMap(item =>
      Object.entries(item).filter(([field]) => field === 'group' || field.toLowerCase().endsWith('groupid')).map(([, value]) => value)
    ))
  ];
  if (references.some(value => removedCategoryIds.has(idOf(value))) && !fallbackCategoryId) {
    throw new Error(target.type === 'income'
      ? 'Nelze odstranit poslední kartu příjmů s položkami. Nejdříve vytvoř jinou kartu příjmů.'
      : 'Nelze odstranit poslední kartu výdajů s položkami. Nejdříve vytvoř jinou kartu výdajů.');
  }
  return removeFinanceGroups(data, [target]);
}
