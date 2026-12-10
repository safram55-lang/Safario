import React, { useEffect, useMemo, useRef, useState } from 'react';
import appPackage from '../package.json';
import { supabase } from './lib/supabase.js';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { LayoutDashboard, Wallet, Building2, CreditCard, TrendingUp, Settings, Plus, Minus, Camera, FileUp, ArrowUpRight, ArrowDownRight, Menu, X, Trash2, PiggyBank, Landmark, Fingerprint, CarFront } from 'lucide-react';

const tr = (cs, en) => localStorage.getItem('safario-language') === 'en' ? (en || cs) : cs;
const APP_VERSION = appPackage.version.split('.').slice(0, 2).join('.');
const money = (n) => new Intl.NumberFormat(localStorage.getItem('safario-language') === 'en' ? 'en-GB' : 'cs-CZ', { style: 'currency', currency: 'CZK', maximumFractionDigits: 0 }).format(Number(n) || 0);
const initial = {
  transactions: [
    { id: 101, title: 'Příjem ze zaměstnání', type: 'income', amount: 54000, group: 'work', category: 'Práce', date: '2026-12-01' },
    { id: 102, title: 'Podnikání', type: 'income', amount: 40000, group: 'otherIncome', category: 'SafraFilm', date: '2026-12-01' },
    { id: 103, title: 'Nájem – byt 1', type: 'income', amount: 16000, group: 'otherIncome', category: 'Nájem', date: '2026-12-01' },
    { id: 104, title: 'Nájem – byt 2', type: 'income', amount: 12000, group: 'otherIncome', category: 'Nájem', date: '2026-12-01' },
    { id: 105, title: 'XTB', type: 'expense', amount: 1000, group: 'otherExpenses', category: 'Investice', date: '2026-12-01' },
    { id: 106, title: 'Telefon', type: 'expense', amount: 3000, group: 'otherExpenses', category: 'Telefon', date: '2026-12-01' },
    { id: 107, title: 'Důchodce', type: 'expense', amount: 300, group: 'otherExpenses', category: 'Ostatní', date: '2026-12-01' },
    { id: 108, title: 'Poplatky – byt 1', type: 'expense', amount: 4000, group: 'otherExpenses', category: 'Bydlení', date: '2026-12-01' },
    { id: 109, title: 'Poplatky – byt 2', type: 'expense', amount: 5000, group: 'otherExpenses', category: 'Bydlení', date: '2026-12-01' }
  ],
  properties: [],
  loans: [
    { id: 201, name: 'Hypotéka 1 – byt Králův Dvůr', balance: 2840000, payment: 15400, originalAmount: 3400000, interestRate: 4.49, nextPaymentDate: '2027-01-15', demo: true },
    { id: 202, name: 'Hypotéka 2 – byt Beroun', balance: 3950000, payment: 19500, originalAmount: 4700000, interestRate: 4.49, nextPaymentDate: '2027-01-15', demo: true },
    { id: 203, name: 'Hypotéka – dům', balance: 3840000, payment: 18500, originalAmount: 4600000, interestRate: 4.49, nextPaymentDate: '2027-01-15', demo: true }
  ],
  investments: [],
  cars: [{ id: 'octavia-sample', name: 'Škoda Octavia', make: 'Škoda', model: 'Octavia', engine: '1.9 TDI', year: '', mileage: '', insurer: '', insuranceAmount: 4500, insuranceFrequency: 'yearly', insuranceDate: '2027-12-10', insuranceValidUntil: '2027-12-10', vignetteValidUntil: '2027-01-31', motValidUntil: '2027-06-30', loanPayment: 0, notes: 'UKÁZKOVÉ HODNOTY – uprav podle skutečných dokladů', demo: true }]
};

function BrandSymbol({ size = 28 }) { return <img src={import.meta.env.BASE_URL + 'safario-icon.svg'} alt="SAFARIO" width={size} height={size} style={{display:'block',objectFit:'contain'}}/>; }

function normalizeRotaryData(data) {
  let investments = Array.isArray(data.investments) ? data.investments : [];
  const cars = Array.isArray(data.cars) ? data.cars : initial.cars;
  let investmentDemoSeeded = Boolean(data.investmentDemoSeeded);
  if (!investmentDemoSeeded) {
    if (investments.length === 0) investments = [
      { id: 'demo-xtb-portfolio', name: 'Modelové portfolio XTB', broker: 'XTB', currency: 'USD', value: 21000, demo: true },
      { id: 'demo-etoro-portfolio', name: 'Modelové portfolio eToro', broker: 'eToro', currency: 'USD', value: 21000, demo: true }
    ];
    investmentDemoSeeded = true;
  }
  let properties = Array.isArray(data.properties) ? data.properties : [];
  let loans = Array.isArray(data.loans) ? data.loans : initial.loans;
  let propertyDemoSeeded = Boolean(data.propertyDemoSeeded);
  if (!propertyDemoSeeded && properties.length === 0) {
    properties = [
      { id: 'demo-house-zelezna', name: 'Rodinný dům – Železná 80', address: 'Železná 80, 266 01 Železná', parcel: 'st. 93; pozemek 75 (ověřit v KN)', value: 16000000, rent: 0, debt: 3840000, demo: true },
      { id: 'demo-flat-kraluv-dvur', name: 'Byt – Králův Dvůr', address: 'Králův Dvůr – přesná adresa k doplnění', value: 5200000, rent: 16000, debt: 2840000, demo: true },
      { id: 'demo-flat-beroun', name: 'Byt – Beroun', address: 'Beroun – přesná adresa k doplnění', value: 4800000, rent: 12000, debt: 3950000, demo: true }
    ];
  }
  if (!propertyDemoSeeded) {
    loans = loans.map((loan, index) => {
      const sample = initial.loans[index];
      if (!sample) return loan;
      return {
        ...loan,
        balance: Number(loan.balance) > 0 ? loan.balance : sample.balance,
        payment: Number(loan.payment) > 0 ? loan.payment : sample.payment,
        originalAmount: Number(loan.originalAmount) > 0 ? loan.originalAmount : sample.originalAmount,
        interestRate: loan.interestRate ?? sample.interestRate,
        nextPaymentDate: loan.nextPaymentDate || sample.nextPaymentDate,
        demo: true
      };
    });
  }
  propertyDemoSeeded = true;
  return { ...data, cars, propertyDemoSeeded, properties, loans, investmentDemoSeeded, investments, transactions: (data.transactions || []).map(x => {
    if (x.category === 'Otočné kolečko') {
      if (x.group === 'otherExpenses') return { ...x, type: 'expense', amount: Number(x.amount) || 0 };
      if (x.group === 'otherIncome') return { ...x, type: 'income', amount: Number(x.amount) || 0 };
    }
    if (!x.group) return { ...x, group: x.type === 'income' ? 'otherIncome' : 'otherExpenses' };
    return x;
  }) };
}

const dataStorageKey = (userId = 'local-only') => userId && userId !== 'local-only' ? 'safario-data-' + userId : 'safario-data';
const persistData = (userId, value) => localStorage.setItem(dataStorageKey(userId), JSON.stringify(value));

function loadData(userId = 'local-only') {
  try {
    const stored = localStorage.getItem(dataStorageKey(userId)) ?? (userId !== 'local-only' ? localStorage.getItem('safario-data') : null);
    const saved = JSON.parse(stored || '{}');
    const data = { ...initial, ...saved };
    if (!Array.isArray(saved.transactions)) data.transactions = initial.transactions;
    data.transactions = data.transactions.map(x => x.title === 'Mzda – hasiči' ? {...x, title:'Příjem ze zaměstnání', category:'Práce'} : x);
    if (!Array.isArray(saved.loans)) data.loans = initial.loans;
    // Remove only the original demo records shipped with early SAFARIO versions.
    data.transactions = (data.transactions || []).filter(x => !(
      (x.id === 1 && x.title === 'Nájem – byt 1') ||
      (x.id === 2 && x.title === 'Nájem – byt 2') ||
      (x.id === 3 && x.title === 'Splátka hypotéky')
    ));
    data.properties = (data.properties || []).filter(x => !(
      (x.id === 1 && x.name === 'Byt 1' && Number(x.rent) === 16000) ||
      (x.id === 2 && x.name === 'Byt 2' && Number(x.rent) === 12000) ||
      (x.id === 3 && x.name === 'Dům' && Number(x.rent) === 0)
    ));
    return normalizeRotaryData(data);
  } catch { return initial; }
}

function Dashboard({ user, onSignOut }) {
  const [data, setData] = useState(() => loadData(user.id));
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('Připojuji cloud…');
  const [locked, setLocked] = useState(true);
  const accountName = user.user_metadata?.full_name || (user.email ? user.email.split('@')[0] : tr('Moje SAFARIO','My SAFARIO'));
  const accountInitials = String(accountName).split(/[ ._-]+/).filter(Boolean).slice(0,2).map(part => part[0].toUpperCase()).join('') || 'SA';
  useEffect(() => {
    if (locked) return;
    if (!supabase) {
      setCloudStatus('Pouze lokálně – data v tomto zařízení');
      setCloudReady(false);
      return;
    }
    let active = true;
    let channel;
    const connect = async () => {
      const localData = loadData(user.id);
      const { data: row, error } = await supabase.from('safario_data').select('data').eq('user_id', user.id).maybeSingle();
      if (!active) return;
      if (error) {
        setCloudStatus('Chyba cloudu – data zůstávají v zařízení');
        setCloudReady(true);
        return;
      }
      if (row?.data) {
        const normalized = normalizeRotaryData(row.data);
        setData(normalized);
        persistData(user.id, normalized);
        localStorage.removeItem('safario-data');
      } else {
        const { error: saveError } = await supabase.from('safario_data').upsert({ user_id: user.id, data: localData });
        if (saveError) setCloudStatus('Cloud zatím není dostupný');
        else {
          persistData(user.id, localData);
          localStorage.removeItem('safario-data');
          setCloudStatus('Data nahrána do cloudu');
        }
      }
      if (!active) return;
      setCloudReady(true);
      channel = supabase.channel('safario-sync-' + user.id).on('postgres_changes', { event: '*', schema: 'public', table: 'safario_data', filter: 'user_id=eq.' + user.id }, payload => {
        if (payload.new?.data) {
          const normalized = normalizeRotaryData(payload.new.data);
          setData(normalized);
          persistData(user.id, normalized);
          setCloudStatus('Synchronizováno');
        }
      }).subscribe();
      setCloudStatus('Synchronizováno');
    };
    connect();
    return () => { active = false; if (channel) supabase.removeChannel(channel); };
  }, [user.id, locked]);
  const [page, setPage] = useState('Přehled');
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState('');
  const [form, setForm] = useState({});
  const [activeTile, setActiveTile] = useState('');
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [selectedBroker, setSelectedBroker] = useState(null);
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrText, setOcrText] = useState('');
  const ocrInputRef = useRef(null);
  const [editingId, setEditingId] = useState(null);
  const [updateStatus, setUpdateStatus] = useState('');
  const [pinValue, setPinValue] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');
  const [unlockValue, setUnlockValue] = useState('');
  const [language, setLanguage] = useState(() => localStorage.getItem('safario-language') || 'cs');
  const [fxRates, setFxRates] = useState({ USD: 21.5, EUR: 23.2, GBP: 27.1, CZK: 1 });
  const [fxUpdatedAt, setFxUpdatedAt] = useState('');
  const [biometryAvailable, setBiometryAvailable] = useState(false);
  useEffect(() => {
    let active = true;
    fetch('https://api.frankfurter.app/latest?from=USD&to=CZK,EUR,GBP', { cache: 'no-store' })
      .then(response => { if (!response.ok) throw new Error('FX unavailable'); return response.json(); })
      .then(result => {
        if (!active || !result?.rates?.CZK || !result?.rates?.EUR || !result?.rates?.GBP) return;
        setFxRates({ USD: result.rates.CZK, EUR: result.rates.CZK / result.rates.EUR, GBP: result.rates.CZK / result.rates.GBP, CZK: 1 });
        setFxUpdatedAt(result.date || new Date().toISOString().slice(0, 10));
      }).catch(() => { if (active) setFxUpdatedAt(''); });
    return () => { active = false; };
  }, []);
  const [biometryEnabled, setBiometryEnabled] = useState(() => localStorage.getItem('safario-biometry') === 'true'); 
  const [apkUrl, setApkUrl] = useState('');
  const [releaseVersion, setReleaseVersion] = useState('');
  const importRef = useRef(null);
  useEffect(() => {
    let active = true;
    BiometricAuth.checkBiometry().then(result => {
      if (active) setBiometryAvailable(Boolean(result?.isAvailable));
    }).catch(() => { if (active) setBiometryAvailable(false); });
    return () => { active = false; };
  }, []);
  const enableBiometry = async () => {
    setPinError('');
    try {
      const result = await BiometricAuth.checkBiometry();
      if (!result?.isAvailable) { setPinError(tr('Telefon nemá dostupné biometrické ověření pro aplikace.','Biometric authentication is not available on this device.')); return; }
      await BiometricAuth.authenticate({
        reason: tr('Potvrď aktivaci biometrického odemykání SAFARIO','Confirm enabling SAFARIO biometric unlock'),
        cancelTitle: tr('Zrušit','Cancel'),
        allowDeviceCredential: true,
        androidTitle: 'SAFARIO',
        androidSubtitle: tr('Zapnout biometrické odemykání','Enable biometric unlock'),
        androidConfirmationRequired: false
      });
      localStorage.setItem('safario-biometry', 'true');
      setBiometryEnabled(true);
      setPinError(tr('Biometrické odemykání je zapnuté.','Biometric unlock is enabled.'));
    } catch (error) {
      setPinError(error?.message || tr('Biometrické ověření se nepodařilo zapnout.','Could not enable biometric authentication.'));
    }
  };
  const disableBiometry = () => {
    localStorage.setItem('safario-biometry', 'false');
    setBiometryEnabled(false);
    setPinError(tr('Biometrické odemykání je vypnuté.','Biometric unlock is disabled.'));
  };
  const unlockWithBiometry = async () => {
    try {
      await BiometricAuth.authenticate({
        reason: 'Odemkni SAFARIO',
        cancelTitle: tr('Použít PIN','Use PIN'),
        allowDeviceCredential: true,
        androidTitle: 'SAFARIO',
        androidSubtitle: tr('Ověř svou totožnost','Verify your identity'),
        androidConfirmationRequired: false
      });
      setLocked(false);
      setUnlockValue('');
      setPinError('');
    } catch (error) {
      if (error?.code !== 'userCancel') setPinError(tr('Biometrické ověření se nepodařilo. Použij PIN.','Biometric verification failed. Use your PIN.'));
    }
  };
  useEffect(() => { if (locked && biometryEnabled && biometryAvailable) unlockWithBiometry(); }, [locked, biometryEnabled, biometryAvailable]);

  const hashPin = async (value) => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, '0')).join('');
  };
  const savePin = async () => {
    if (!/^\d{4}$/.test(pinValue)) { setPinError(tr('PIN musí mít přesně 4 číslice.','PIN must contain exactly 4 digits.')); return; }
    if (pinValue !== pinConfirm) { setPinError(tr('Zadané PINy se neshodují.','The PINs do not match.')); return; }
    localStorage.setItem('safario-pin-hash', await hashPin(pinValue));
    setPinValue(''); setPinConfirm(''); setPinError(tr('PIN byl uložen v tomto zařízení.','PIN saved on this device.'));
    if (supabase && user.id !== 'local-only') {
      const { data: row } = await supabase.from('safario_data').select('data').eq('user_id', user.id).maybeSingle();
      if (row?.data) { const restored = normalizeRotaryData(row.data); setData(restored); persistData(user.id, restored); }
    }
    setLocked(false);
  };
  const unlockWithPin = async () => {
    const saved = localStorage.getItem('safario-pin-hash');
    if (saved && await hashPin(unlockValue) === saved) {
      if (supabase && user.id !== 'local-only') {
        const { data: row, error } = await supabase.from('safario_data').select('data').eq('user_id', user.id).maybeSingle();
        if (error) { setPinError(tr('Data se nepodařilo načíst z cloudu. Zkus to znovu.','Could not load data from the cloud. Try again.')); return; }
        const restored = row?.data ? normalizeRotaryData(row.data) : { transactions: [], properties: [], loans: [], investments: [] };
        setData(restored); persistData(user.id, restored);
      }
      setLocked(false); setUnlockValue(''); setPinError('');
    } else setPinError(tr('Nesprávný PIN.','Incorrect PIN.'));
  };
  const checkForUpdate = async () => {
    setUpdateStatus(tr('Kontroluji dostupnou verzi…','Checking for an available version…'));
    setApkUrl('');
    try {
      const isElectron = navigator.userAgent.includes('Electron');
      if ('serviceWorker' in navigator && !Capacitor.isNativePlatform() && !isElectron) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) await registration.update();
        const waiting = registration?.waiting;
        if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
        setUpdateStatus(tr('Kontrola webové verze dokončena. Pokud je připravena nová verze, aplikace se sama obnoví.','Web version check completed. If a new version is ready, the app will refresh automatically.'));
        return;
      }
      const releaseUrl = isElectron
        ? 'https://api.github.com/repos/safram55-lang/Safario/releases/tags/windows-latest'
        : 'https://api.github.com/repos/safram55-lang/Safario/releases/latest';
      const response = await fetch(releaseUrl, { cache: 'no-store' });
      if (!response.ok) throw new Error(tr('Zatím není zveřejněna instalační verze.','No installable version has been published yet.'));
      const release = await response.json();
      if (!isElectron && !String(release.body || '').includes('SAFARIO_SIGNED_RELEASE')) throw new Error(tr('Aktualizace APK zatím nejsou připravené. Nejprve je potřeba nastavit trvalý podpis aplikace.','APK updates are not ready yet. A permanent app signing key must be configured first.'));
      const installer = (release.assets || []).find(asset => isElectron ? asset.name.endsWith('.exe') : asset.name.endsWith('.apk'));
      if (!installer) throw new Error(tr('Vydání zatím neobsahuje instalační soubor.','The release does not contain an installer yet.'));
      setReleaseVersion(release.name || release.tag_name);
      setApkUrl(installer.browser_download_url);
      setUpdateStatus(tr('Je dostupná verze ','Version available: ') + (release.name || release.tag_name) + '.');
    } catch (error) {
      setUpdateStatus(error.message || tr('Aktualizaci se nepodařilo ověřit. Zkus to znovu.','Could not check for updates. Try again.'));
    }
  };
  const reloadApp = async () => {
    setUpdateStatus(tr('Obnovuji aplikaci a kontroluji nejnovější soubory…','Refreshing the app and checking the latest files…'));
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.update();
          if (registration.waiting) registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
    } catch {}
    window.location.reload();
  };
  const downloadUpdate = async () => {
    if (!apkUrl) return;
    const isElectron = navigator.userAgent.includes('Electron');
    try {
      await Browser.open({ url: apkUrl, presentationStyle: 'popover' });
      setUpdateStatus(isElectron
        ? tr('Otevřel se odkaz na instalátor Windows. Stáhni soubor .exe, zavři SAFARIO a spusť instalaci.','The Windows installer link is open. Download the .exe file, close SAFARIO and run the installer.')
        : tr('Otevřel se prohlížeč Androidu. Stáhni APK a potvrď instalaci. Pokud Android nabídne blokování instalace, povol instalaci z tohoto zdroje.','Android browser opened. Download the APK and confirm installation. If Android blocks the install, allow installs from this source.'));
    } catch {
      window.location.href = apkUrl;
      setUpdateStatus(isElectron
        ? tr('Stahuji instalátor Windows. Po stažení zavři SAFARIO a spusť soubor .exe.','Downloading the Windows installer. After downloading, close SAFARIO and run the .exe file.')
        : tr('Otevírám stažení APK. Po stažení klepni na soubor a potvrď instalaci.','Opening APK download. After downloading, tap the file and confirm installation.'));
    }
  };
  const resetAllData = async () => {
    if (!window.confirm(tr('Opravdu chceš trvale vymazat všechny příjmy, výdaje, nemovitosti, hypotéky, investice i vozidla? Tuto akci nelze vrátit.','Permanently delete all income, expenses, properties, loans, investments and vehicles? This cannot be undone.'))) return;
    const empty = { transactions: [], properties: [], loans: [], investments: [], cars: [], customGroups: [], hiddenGeneratedTransactions: [], propertyDemoSeeded: true, investmentDemoSeeded: true };
    setData(empty);
    persistData(user.id, empty);
    setActiveTile('');
    setModal('');
    if (supabase && user.id !== 'local-only') {
      const { error } = await supabase.from('safario_data').upsert({ user_id: user.id, data: empty });
      setCloudStatus(error ? tr('Cloud se nepodařilo vymazat.','Could not clear cloud data.') : tr('Všechna data byla vymazána.','All data has been cleared.'));
    } else setCloudStatus(tr('Všechna data byla vymazána.','All data has been cleared.'));
  };
  const exportBackup = () => { const blob = new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString(), app: 'SAFARIO' }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `safario-zaloha-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url); };
  const importBackup = (file) => { if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const parsed = JSON.parse(String(reader.result)); if (!parsed || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.properties) || !Array.isArray(parsed.loans) || !Array.isArray(parsed.investments)) throw new Error('Neplatná záloha'); save({ transactions: parsed.transactions, properties: parsed.properties, loans: parsed.loans, investments: parsed.investments, cars: Array.isArray(parsed.cars) ? parsed.cars : [], customGroups: Array.isArray(parsed.customGroups) ? parsed.customGroups : [], hiddenGeneratedTransactions: Array.isArray(parsed.hiddenGeneratedTransactions) ? parsed.hiddenGeneratedTransactions : [], propertyDemoSeeded: true, investmentDemoSeeded: true }); alert(tr('Záloha byla obnovena.','Backup restored.')); } catch { alert(tr('Soubor není platná záloha SAFARIO.','This is not a valid SAFARIO backup.')); } }; reader.readAsText(file); };
  const save = async (next) => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthKey = date => date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2,'0') + '-01';
    const generated = [];
    (next.properties || []).forEach(p => { if (Number(p.rent) > 0) generated.push({ id: 'auto-rent-' + p.id, autoGenerated: true, sourceId: p.id, title: 'Nájem – ' + (p.name || 'nemovitost'), type: 'income', amount: Number(p.rent), group: 'otherIncome', category: 'Nájem', date: monthKey(monthStart) }); });
    (next.loans || []).forEach(l => { if (Number(l.payment) > 0) generated.push({ id: 'auto-loan-' + l.id, autoGenerated: true, sourceId: l.id, title: 'Splátka úvěru – ' + (l.name || 'úvěr'), type: 'expense', amount: Number(l.payment), group: 'otherExpenses', category: l.propertyId ? 'Hypotéka' : 'Úvěr', date: monthKey(monthStart) }); });
    (next.investments || []).forEach(i => {
      const amount = Number(i.monthlyContribution || 0);
      if (amount <= 0) return;
      const startValue = i.monthlyContributionFrom || monthKey(monthStart);
      const parsed = /^\d{4}-\d{2}/.test(startValue) ? new Date(startValue.slice(0,7) + '-01T12:00:00') : monthStart;
      const start = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
      if (start > monthStart) return;
      for (let cursor = new Date(start); cursor <= monthStart; cursor.setMonth(cursor.getMonth()+1)) {
        const date = monthKey(cursor);
        generated.push({ id: 'auto-invest-' + i.id + '-' + date.slice(0,7), autoGenerated: true, sourceId: i.id, title: 'Investice – ' + (i.broker || 'Ostatní'), type: 'expense', amount, group: 'otherExpenses', category: 'Investice', date, note: 'Pravidelný vklad · ' + (i.name || i.symbol || 'Portfolio') + ' · ' + (i.broker || 'Ostatní') });
      }
    });
    (next.cars || []).forEach(c => {
      const amount = Number(c.insuranceAmount || 0);
      const divisor = c.insuranceFrequency === 'monthly' ? 1 : c.insuranceFrequency === 'quarterly' ? 3 : c.insuranceFrequency === 'half-yearly' ? 6 : 12;
      if (amount > 0) generated.push({ id: 'auto-insurance-' + c.id, autoGenerated: true, sourceId: c.id, title: 'Pojištění vozidla – ' + (c.name || c.model || 'vozidlo'), type: 'expense', amount: Math.round(amount / divisor), group: 'otherExpenses', category: 'Roční a pravidelné platby', date: monthKey(monthStart), note: 'Přepočet na měsíc; platba ' + (c.insuranceFrequency || 'yearly') });
      if (Number(c.loanPayment) > 0) generated.push({ id: 'auto-car-loan-' + c.id, autoGenerated: true, sourceId: c.id, title: 'Splátka úvěru na auto – ' + (c.name || c.model || 'vozidlo'), type: 'expense', amount: Number(c.loanPayment), group: 'otherExpenses', category: 'Úvěr na automobil', date: monthKey(monthStart) });
    });
    const hiddenGenerated = new Set((next.hiddenGeneratedTransactions || []).map(String));
    const visibleGenerated = generated.filter(t => !hiddenGenerated.has(String(t.id)));
    const manual = (next.transactions || []).filter(t => !t.autoGenerated);
    const normalized = { ...next, transactions: [...visibleGenerated, ...manual] };
    setData(normalized);
    persistData(user.id, normalized);
    if (cloudReady && supabase) {
      const { error } = await supabase.from('safario_data').upsert({ user_id: user.id, data: normalized });
      setCloudStatus(error ? 'Chyba synchronizace – lokální záloha zachována' : 'Synchronizováno');
    }
  };
  const totals = useMemo(() => {
    const income = data.transactions.filter(x => x.type === 'income').reduce((s, x) => s + Number(x.amount || 0), 0);
    const transactionExpenses = data.transactions.filter(x => x.type === 'expense').reduce((s, x) => s + Number(x.amount || 0), 0);
    const loanPayments = data.loans.reduce((s, x) => s + Number(x.payment || 0), 0);
    const expense = transactionExpenses;
    const assets = data.properties.reduce((s, x) => s + Number(x.value || 0), 0) + data.investments.reduce((s, x) => s + Number(x.value || 0) * (fxRates[x.currency || 'CZK'] || 1), 0);
    const debt = data.loans.reduce((s, x) => s + Number(x.balance || 0), 0) + data.properties.reduce((s, x) => s + Number(x.debt || 0), 0);
    return { income, expense, assets, debt, net: assets - debt };
  }, [data, fxRates]);
  const brokerUrls = { XTB: 'https://www.xtb.com/cz', eToro: 'https://www.etoro.com/cs-cz/', 'Interactive Brokers': 'https://www.interactivebrokers.com/', 'Trading 212': 'https://www.trading212.com/', DEGIRO: 'https://www.degiro.cz/', 'Fio e-Broker': 'https://www.fio.cz/akcie-investice', 'Patria Finance': 'https://www.patria.cz/', Saxo: 'https://www.home.saxo/', Revolut: 'https://www.revolut.com/cs-CZ/', Robinhood: 'https://robinhood.com/' };
  const investmentTotalCzk = data.investments.reduce((sum, item) => sum + Number(item.value || 0) * (fxRates[item.currency || 'CZK'] || 1), 0);
  const investmentTotalUsd = investmentTotalCzk / (fxRates.USD || 1);
  const investmentBrokers = [...new Set(data.investments.map(item => item.broker || tr('Ostatní','Other')))].map(broker => {
    const items = data.investments.filter(item => (item.broker || tr('Ostatní','Other')) === broker);
    const totalCzk = items.reduce((sum, item) => sum + Number(item.value || 0) * (fxRates[item.currency || 'CZK'] || 1), 0);
    return { broker, items, totalCzk, share: investmentTotalCzk ? totalCzk / investmentTotalCzk * 100 : 0 };
  });
  const formatCurrency = (value, currency) => new Intl.NumberFormat(language === 'en' ? 'en-GB' : 'cs-CZ', { style: 'currency', currency: currency || 'CZK', maximumFractionDigits: currency === 'CZK' ? 0 : 2 }).format(Number(value) || 0);
  const nav = language === 'en' ? [
    ['Overview', LayoutDashboard], ['Transactions', Wallet], ['Properties', Building2], ['Loans', CreditCard], ['Investments', TrendingUp], ['Vehicle fleet', CarFront], ['Settings', Settings]
  ] : [
    ['Přehled', LayoutDashboard], ['Pohyby', Wallet], ['Nemovitosti', Building2], ['Úvěry', CreditCard], ['Investice', TrendingUp], ['Vozový park', CarFront], ['Nastavení', Settings]
  ];
  const openAdd = (kind) => { setEditingId(null); setForm(kind === 'investment' ? { broker: 'XTB', currency: 'USD', name: '', symbol: '', assetType: 'Akcie', value: '', monthlyContribution: '', monthlyContributionFrom: new Date().toISOString().slice(0,7)+'-01' } : kind === 'car' ? { name:'',make:'',model:'',engine:'',year:'',mileage:'',insurer:'',insuranceAmount:'',insuranceFrequency:'yearly',insuranceDate:'',insuranceValidUntil:'',vignetteValidUntil:'',motValidUntil:'',loanPayment:'',oilType:'',oilCapacityLiters:'',notes:'' } : { date: new Date().toISOString().slice(0, 10), type: 'expense', group: 'otherExpenses' }); setModal(kind); };
  const openEditInvestment = (item) => { setEditingId(item.id); setForm({ name: item.name, symbol: item.symbol || '', assetType: item.assetType || 'Akcie', broker: item.broker || 'XTB', currency: item.currency || 'CZK', value: String(item.value ?? 0), monthlyContribution: String(item.monthlyContribution ?? ''), monthlyContributionFrom: item.monthlyContributionFrom || new Date().toISOString().slice(0,7)+'-01' }); setOcrText(''); setOcrStatus(''); setModal('investment'); };
  const openEditProperty = (item) => { setEditingId(item.id); setForm({ ...item }); setModal('property'); };
  const openEditCar = (item) => { setEditingId(item.id); setForm({ ...item }); setModal('car'); };
  const exportCarCalendar = (car) => {
    const pad = n => String(n).padStart(2, '0');
    const escapeIcs = value => String(value || '').replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
    const items = [
      ['Platnost pojištění', car.insuranceValidUntil],
      ['Dálniční známka', car.vignetteValidUntil],
      ['Technická kontrola (STK)', car.motValidUntil]
    ].filter(([, date]) => /^\d{4}-\d{2}-\d{2}$/.test(date || ''));
    if (!items.length) { alert('Nejdřív vyplň alespoň jedno datum platnosti.'); return; }
    const carName = car.name || [car.make, car.model].filter(Boolean).join(' ') || 'Vozidlo';
    const dateOnly = d => d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate());
    const events = items.flatMap(([label, date], index) => {
      const due = new Date(date + 'T12:00:00');
      const reminder = new Date(due); reminder.setDate(reminder.getDate() - 14);
      const uid = String(car.id)+'-'+index+'-'+dateOnly(due)+'@safario';
      return [
        'BEGIN:VEVENT','UID:'+uid+'-reminder','DTSTAMP:'+dateOnly(new Date())+'T080000Z',
        'DTSTART;VALUE=DATE:'+dateOnly(reminder),'DTEND;VALUE=DATE:'+dateOnly(new Date(reminder.getFullYear(),reminder.getMonth(),reminder.getDate()+1)),
        'SUMMARY:'+escapeIcs('Upozornění: '+label+' – '+carName),
        'DESCRIPTION:'+escapeIcs('Za 14 dní končí platnost. Termín: '+date+'. Vozidlo: '+carName+'.'),
        'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+escapeIcs(label+' – '+carName),'END:VALARM','END:VEVENT',
        'BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+dateOnly(new Date())+'T080000Z',
        'DTSTART;VALUE=DATE:'+date.replaceAll('-',''),'DTEND;VALUE=DATE:'+dateOnly(new Date(due.getFullYear(),due.getMonth(),due.getDate()+1)),
        'SUMMARY:'+escapeIcs(label+' – '+carName),
        'DESCRIPTION:'+escapeIcs('Platnost končí dnes. Vozidlo: '+carName+'.'),
        'END:VEVENT'
      ];
    }).join('\r\n');
    const calendar = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//SAFARIO//Vehicle reminders//CS\r\nCALSCALE:GREGORIAN\r\n'+events+'\r\nEND:VCALENDAR';
    const url = URL.createObjectURL(new Blob([calendar], {type:'text/calendar;charset=utf-8'}));
    const a = document.createElement('a'); a.href=url; a.download='safario-upozorneni-'+String(carName).toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.ics'; a.click(); URL.revokeObjectURL(url);
  };

  const readPortfolioDocument = async (file) => {
    if (!file) return;
    setOcrStatus(tr('Čtu dokument nebo fotografii…','Reading document or photo…'));
    setOcrText('');
    try {
      let textContent = '';
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.mjs', import.meta.url).toString();
        const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        let ocrWorker = null;
        for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
          const page = await pdf.getPage(pageNo);
          const content = await page.getTextContent();
          let pageText = content.items.map(item => item.str).join(' ');
          if (!pageText.trim()) {
            if (!ocrWorker) { const { createWorker } = await import('tesseract.js'); ocrWorker = await createWorker('ces+eng'); }
            const viewport = page.getViewport({ scale: 1.8 });
            const canvas = document.createElement('canvas'); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
            const result = await ocrWorker.recognize(canvas); pageText = result.data.text || '';
          }
          textContent += pageText + '\n';
        }
        if (ocrWorker) await ocrWorker.terminate();
      } else {
        const { createWorker } = await import('tesseract.js');
        const worker = await createWorker('ces+eng');
        const result = await worker.recognize(file); textContent = result.data.text || ''; await worker.terminate();
      }
      setOcrText(textContent);
      const normalized = textContent.replace(/\s+/g,' ');
      const amountAfter = (labels) => { for (const label of labels) { const match = normalized.match(new RegExp(label+'[^0-9]{0,35}([0-9][0-9 .\\u00a0]*[, .]?[0-9]{0,2})','i')); if (match) { const number = Number(match[1].replace(/[ .\\u00a0]/g,'').replace(',','.')); if (Number.isFinite(number) && number > 0) return String(number); } } return ''; };
      if (modal === 'loan') setForm(prev=>({...prev,balance:amountAfter(['zbývá doplatit','zůstatek úvěru','aktuální zůstatek','nesplacená jistina'])||prev.balance,originalAmount:amountAfter(['původní výše úvěru','výše úvěru','celková výše úvěru'])||prev.originalAmount,payment:amountAfter(['měsíční splátka','výše splátky','splátka úvěru'])||prev.payment,interestRate:amountAfter(['úroková sazba','úrok'])||prev.interestRate}));
    if (modal === 'investment') { const currency = /\\bEUR\\b|€/.test(normalized)?'EUR':/\\bGBP\\b|£/.test(normalized)?'GBP':/\\bCZK\\b|Kč/.test(normalized)?'CZK':'USD'; setForm(prev=>({...prev,currency,value:amountAfter(['celková hodnota portfolia','hodnota portfolia','portfolio value','account value','equity'])||prev.value})); }
      setOcrStatus(textContent.trim()?tr('Text byl rozpoznán. Zkontroluj navržené hodnoty a před uložením je ověř.','Text recognized. Review the suggested values before saving.') : tr('V dokumentu se nepodařilo najít čitelný text.','No readable text was found in the document.'));
    } catch (error) { setOcrStatus(tr('Načtení se nepodařilo: ','Could not read file: ')+(error?.message||'unknown error')); }
  };
  const submit = (e) => {
    e.preventDefault();
    const id = Date.now();
    if (modal === 'transaction') { let group = form.group || (form.type === 'income' ? 'otherIncome' : 'otherExpenses'); let customGroups = data.customGroups || []; if (form.createCustomGroup && !editingId) { group = 'custom-' + form.type + '-' + id; customGroups = [...customGroups, { id: group, name: String(form.title || '').trim() || (form.type === 'income' ? 'Další příjem' : 'Další výdaj'), type: form.type }]; } const transaction = { ...form, id: editingId || id, amount: Number(form.amount), group }; delete transaction.createCustomGroup; save({ ...data, customGroups, transactions: editingId ? data.transactions.map(x => x.id === editingId ? transaction : x) : [transaction, ...data.transactions] }); }
    if (modal === 'newGroup') { const name = String(form.name || '').trim(); if (!name) { alert(tr('Zadej název nové složky.','Enter a name for the new category.')); return; } const group = { id: 'custom-' + form.type + '-' + id, name, type: form.type === 'income' ? 'income' : 'expense' }; save({ ...data, customGroups: [...(data.customGroups || []), group] }); }
    if (modal === 'property') save({ ...data, properties: editingId ? data.properties.map(x => x.id === editingId ? { ...form, id: editingId, value: Number(form.value || 0), rent: Number(form.rent || 0), debt: Number(form.debt || 0) } : x) : [...data.properties, { ...form, id, value: Number(form.value || 0), rent: Number(form.rent || 0), debt: Number(form.debt || 0) }] });
    if (modal === 'loan') save({ ...data, loans: editingId ? data.loans.map(x => x.id === editingId ? { ...form, id: editingId, balance: Number(form.balance || 0), payment: Number(form.payment || 0), originalAmount: Number(form.originalAmount || 0), interestRate: Number(form.interestRate || 0) } : x) : [...data.loans, { ...form, id, balance: Number(form.balance || 0), payment: Number(form.payment || 0), originalAmount: Number(form.originalAmount || 0), interestRate: Number(form.interestRate || 0) }] });
    if (modal === 'investment') {
      const investment = { ...form, id: editingId || id, value: Number(form.value || 0), broker: form.broker === 'Ostatní' ? (form.brokerOther?.trim() || 'Ostatní') : (form.broker || 'XTB'), currency: form.currency || 'USD' };
      save({ ...data, investments: editingId ? data.investments.map(x => x.id === editingId ? investment : x) : [...data.investments, investment] });
    }
    if (modal === 'car') {
      const car = { ...form, id: editingId || id, insuranceAmount: Number(form.insuranceAmount || 0), year: form.year ? Number(form.year) : '', mileage: form.mileage ? Number(form.mileage) : '', insuranceFrequency: form.insuranceFrequency || 'yearly' };
      save({ ...data, cars: editingId ? (data.cars || []).map(x => x.id === editingId ? car : x) : [...(data.cars || []), car] });
    }
    setEditingId(null);
    setModal('');
  };
  const remove = (collection, id) => {
    const current = data[collection] || [];
    const target = current.find(item => String(item.id) === String(id));
    const next = { ...data, [collection]: current.filter(item => String(item.id) !== String(id)) };
    if (collection === 'transactions' && target?.autoGenerated) {
      next.hiddenGeneratedTransactions = [...new Set([...(data.hiddenGeneratedTransactions || []).map(String), String(id)])];
    }
    save(next);
  };

  if (locked) {
    const hasPin = Boolean(localStorage.getItem('safario-pin-hash'));
    return <div className='pin-lock'><div className='pin-lock-card'>
      <select className='pin-language' aria-label={tr('Jazyk aplikace','App language')} value={language} onChange={e=>{setLanguage(e.target.value);localStorage.setItem('safario-language',e.target.value);}}><option value='cs'>Čeština</option><option value='en'>English</option></select>
      <div className='pin-lock-logo'><img src={import.meta.env.BASE_URL + 'safario-logo.svg'} alt='SAFARIO'/></div>
      <div className='pin-lock-brand'>SAFARIO</div>
      {!hasPin && <h2>{tr('Zabezpečení SAFARIO','Secure SAFARIO')}</h2>}
      <p>{hasPin ? tr('Zadej svůj čtyřmístný PIN.','Enter your four-digit PIN.') : tr('Vytvoř si čtyřmístný PIN pro přístup k financím.','Create a four-digit PIN to access your finances.')}</p>
      {!hasPin && <label className='pin-field'><span>{tr('Nový PIN','New PIN')}</span><input autoFocus inputMode='numeric' maxLength='4' type='password' placeholder='••••' value={pinValue} onChange={e=>setPinValue(e.target.value.replace(/\D/g,'').slice(0,4))}/></label>}
      {hasPin && <input autoFocus inputMode='numeric' maxLength='4' type='password' placeholder='••••' value={unlockValue} onChange={e=>setUnlockValue(e.target.value.replace(/\D/g,'').slice(0,4))} onKeyDown={e=>{if(e.key==='Enter')unlockWithPin();}}/>}
      {!hasPin && <label className='pin-field'><span>{tr('Potvrzení PINu','Confirm PIN')}</span><input inputMode='numeric' maxLength='4' type='password' placeholder='••••' value={pinConfirm} onChange={e=>setPinConfirm(e.target.value.replace(/\D/g,'').slice(0,4))}/></label>}
      <button className='primary' onClick={hasPin ? unlockWithPin : savePin}>{hasPin ? tr('Odemknout PINem','Unlock with PIN') : tr('Uložit PIN','Save PIN')}</button>
      {hasPin && biometryEnabled && biometryAvailable && <button className='secondary' onClick={unlockWithBiometry}><Fingerprint size={17}/> {tr('Odemknout biometricky','Unlock with biometrics')}</button>}
      {pinError&&<small>{pinError}</small>}
    </div></div>;
  }
  return <div className="app-shell">
    <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
      <div className="brand"><div className="brand-mark"><img src={import.meta.env.BASE_URL + 'safario-icon.svg'} alt='SAFARIO'/></div><div><b>SAFARIO</b><small>FINANCE & ASSETS</small></div><button className="close-menu" onClick={() => setMenuOpen(false)}><X size={18}/></button></div>
      <div className="nav-label">{tr('HLAVNÍ MENU','MAIN MENU')}</div>
      {nav.map(([label, Icon]) => <button key={label} className={'nav-item ' + (page === label ? 'active' : '')} onClick={() => { setPage(label); setMenuOpen(false); }}><Icon size={18}/>{label}</button>)}
      <div className="sidebar-bottom"><div className="profile"><div className="avatar">{accountInitials}</div><div><b>{accountName}</b><small>{user.email || tr('Osobní účet','Personal account')}</small></div></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMenuOpen(true)}><Menu/></button><div className="topbar-heading"><h1 className="topbar-title">{tr('Majetek & finance','Assets & Finance')}</h1></div><div className="top-actions"><button className="secondary" onClick={async()=>{if(user.id==='local-only'){setLocked(true);setUnlockValue('');setPinError('');setActiveTile('');setModal('');return;}try{await onSignOut();}catch(error){setCloudStatus(error?.message||'Odhlášení se nepodařilo.');}}}>{tr('Odhlásit','Lock app')}</button></div></header>
      {(page === 'Přehled' || page === 'Overview') && <><section className="stats-grid">
          <button className="stat-card" onClick={() => setActiveTile('mortgages')}><div className="stat-top"><span>{tr('HYPOTÉKY','LOANS')}</span><Landmark size={18}/></div><b className="red">{money(data.loans.reduce((s,x)=>s+Number(x.payment||0),0))}</b><small>{tr('Měsíční splátky – klikni pro detail','Monthly payments – click for details')}</small></button>
          <button className="stat-card" onClick={() => setActiveTile('work')}><div className="stat-top"><span>{tr('PŘÍJEM ZE ZAMĚSTNÁNÍ','EMPLOYMENT INCOME')}</span><ArrowUpRight size={18}/></div><b className="green">{money(data.transactions.filter(x=>x.type==='income' && x.group==='work').reduce((s,x)=>s+Number(x.amount||0),0))}</b><small>{tr('Příjem ze zaměstnání – klikni pro detail','Employment income – click for details')}</small></button>
          <div className="panel" style={{gridColumn:'1 / -1',padding:14}}><div className="balance-line"><span>{tr('Zůstatek z práce po odečtení hypoték','Employment income after loan payments')}</span><b className={data.transactions.filter(x=>x.type==='income'&&x.group==='work').reduce((s,x)=>s+Number(x.amount||0),0)-data.loans.reduce((s,x)=>s+Number(x.payment||0),0)>=0?'green':'red'}>{money(data.transactions.filter(x=>x.type==='income'&&x.group==='work').reduce((s,x)=>s+Number(x.amount||0),0)-data.loans.reduce((s,x)=>s+Number(x.payment||0),0))}</b></div></div>
          <button className="stat-card" onClick={() => setActiveTile('otherExpenses')}><div className="stat-top"><span>{tr('OSTATNÍ VÝDAJE','OTHER EXPENSES')}</span><ArrowDownRight size={18}/></div><b className="red">{money(data.transactions.filter(x=>x.type==='expense' && x.group==='otherExpenses').reduce((s,x)=>s+Number(x.amount||0),0))}</b><small>{tr('Telefon, bydlení, investice a další – klikni pro detail','Phone, housing, investments and more – click for details')}</small></button>
          {(data.customGroups || []).filter(group=>group.type==='expense').map(group => <button key={group.id} className="stat-card" onClick={() => setActiveTile(group.id)}><div className="stat-top"><span>{group.name.toUpperCase()}</span><ArrowDownRight size={18}/></div><b className="red">{money(data.transactions.filter(x=>x.group===group.id).reduce((s,x)=>s+Number(x.amount||0),0))}</b><small>{tr('Samostatná složka – klikni pro detail','Separate category – click for details')}</small></button>)}
          <button className="stat-card" onClick={() => setActiveTile('otherIncome')}><div className="stat-top"><span>{tr('OSTATNÍ PŘÍJMY','OTHER INCOME')}</span><ArrowUpRight size={18}/></div><b className="green">{money(data.transactions.filter(x=>x.type==='income' && x.group==='otherIncome').reduce((s,x)=>s+Number(x.amount||0),0))}</b><small>{tr('Podnikání, nájmy a další – klikni pro detail','Business, rent and more – click for details')}</small></button>
          {(data.customGroups || []).filter(group=>group.type==='income').map(group => <button key={group.id} className="stat-card" onClick={() => setActiveTile(group.id)}><div className="stat-top"><span>{group.name.toUpperCase()}</span><ArrowUpRight size={18}/></div><b className="green">{money(data.transactions.filter(x=>x.group===group.id).reduce((s,x)=>s+Number(x.amount||0),0))}</b><small>{tr('Samostatná složka – klikni pro detail','Separate category – click for details')}</small></button>)}
          <div className="stats-quick-add"><button type="button" className="mini-add-circle" title={tr('Přidat další příjem nebo výdaj','Add another income or expense')} aria-label={tr('Přidat další příjem nebo výdaj','Add another income or expense')} onClick={() => setActiveTile('addOther')}><Plus size={17}/></button></div>
          <div className="panel" style={{gridColumn:'1 / -1',padding:14}}><div className="balance-line"><span>{tr('Zůstatek ostatních příjmů po ostatních výdajích','Other income after other expenses')}</span><b className={data.transactions.filter(x=>x.type==='income'&&x.group==='otherIncome').reduce((s,x)=>s+Number(x.amount||0),0)-data.transactions.filter(x=>x.type==='expense'&&x.group==='otherExpenses').reduce((s,x)=>s+Number(x.amount||0),0)>=0?'green':'red'}>{money(data.transactions.filter(x=>x.type==='income'&&x.group==='otherIncome').reduce((s,x)=>s+Number(x.amount||0),0)-data.transactions.filter(x=>x.type==='expense'&&x.group==='otherExpenses').reduce((s,x)=>s+Number(x.amount||0),0))}</b></div></div>
        </section>
        <section className="panel" style={{marginTop:16}}><div className="panel-head"><div><span className="eyebrow">{tr('MĚSÍČNÍ BILANCE','MONTHLY BALANCE')}</span><h3>{tr('Příjmy minus výdaje','Income minus expenses')}</h3></div></div><div className="balance-line"><span>{tr('Příjem ze zaměstnání po odečtení hypoték','Employment income after mortgage payments')}</span><b className="green">{money(data.transactions.filter(x=>x.type==='income' && x.group==='work').reduce((s,x)=>s+Number(x.amount||0),0)-data.loans.reduce((s,x)=>s+Number(x.payment||0),0))}</b></div><div className="balance-line"><span>{tr('Celkový měsíční výsledek po všech výdajích','Monthly result after all expenses')}</span><b className={data.transactions.filter(x=>x.type==='income').reduce((s,x)=>s+Number(x.amount||0),0)-data.transactions.filter(x=>x.type==='expense').reduce((s,x)=>s+Number(x.amount||0),0)>=0?'green':'red'}>{money(data.transactions.filter(x=>x.type==='income').reduce((s,x)=>s+Number(x.amount||0),0)-data.loans.reduce((s,x)=>s+Number(x.payment||0),0)-data.transactions.filter(x=>x.type==='expense').reduce((s,x)=>s+Number(x.amount||0),0))}</b></div></section>
        <section className="content-grid"><div className="panel"><div className="panel-head"><div><span className="eyebrow">{tr('PENĚŽNÍ TOK','CASH FLOW')}</span><h3>{tr('Příjmy a výdaje','Income and expenses')}</h3></div><button className="text-button" onClick={() => setPage(language==='en'?'Transactions':'Pohyby')}>{tr('Všechny pohyby →','All transactions →')}</button></div><div className="flow-row"><div className="flow-box positive"><ArrowUpRight/><small>{tr('Příjmy','Income')}</small><b>{money(totals.income)}</b></div><div className="flow-box negative"><ArrowDownRight/><small>{tr('Výdaje','Expenses')}</small><b>{money(totals.expense)}</b></div></div><div className="cashflow-meters"><ProgressMeter label={tr('Celkové příjmy','Total income')} value={totals.income}/><ProgressMeter label={tr('Celkové výdaje včetně hypoték','Total expenses including mortgages')} value={totals.expense} tone="expense"/></div><div className="balance-line"><span>{tr('Rozdíl v evidenci','Net balance')}</span><b className={totals.income - totals.expense >= 0 ? 'green' : 'red'}>{money(totals.income - totals.expense)}</b></div></div>
        <div className="panel quick-panel"><div className="panel-head"><div><span className="eyebrow">{tr('RYCHLÉ AKCE','QUICK ACTIONS')}</span><h3>{tr('Přidat záznam','Add a record')}</h3></div></div><button className="quick-action" onClick={() => openAdd('transaction')}><span className="quick-icon"><Wallet/></span><span><b>{tr('Příjem nebo výdaj','Income or expense')}</b><small>{tr('Zapsat finanční pohyb','Record a transaction')}</small></span><Plus/></button><button className="quick-action" onClick={() => openAdd('property')}><span className="quick-icon"><Building2/></span><span><b>{tr('Nemovitost','Property')}</b><small>{tr('Přidat byt nebo dům','Add an apartment or house')}</small></span><Plus/></button><button className="quick-action" onClick={() => openAdd('loan')}><span className="quick-icon"><CreditCard/></span><span><b>{tr('Úvěr','Loan')}</b><small>{tr('Zaevidovat hypotéku','Record a mortgage')}</small></span><Plus/></button></div></section>
        <section className="panel"><div className="panel-head"><div><span className="eyebrow">{tr('POSLEDNÍ AKTIVITY','RECENT ACTIVITY')}</span><h3>{tr('Poslední pohyby','Recent transactions')}</h3></div><button className="text-button" onClick={() => setPage(language==='en'?'Transactions':'Pohyby')}>{tr('Zobrazit vše →','View all →')}</button></div><Transactions items={data.transactions.slice(0, 5)} onDelete={(id) => remove('transactions', id)}/></section>
      </>}
      {(page === 'Pohyby' || page === 'Transactions') && <section className="panel page-panel"><div className="panel-head"><div><span className="eyebrow">{tr('PŘÍJMY A VÝDAJE','INCOME AND EXPENSES')}</span><h3>{tr('Finanční pohyby','Transactions')}</h3></div><button className="primary" onClick={() => openAdd('transaction')}><Plus size={16}/> {tr('Přidat příjem nebo výdaj','Add income or expense')}</button></div><Transactions items={data.transactions} onDelete={(id) => remove('transactions', id)}/></section>}
      {(page === 'Nemovitosti' || page === 'Properties') && <section className="panel page-panel"><div className="panel-head"><div><span className="eyebrow">{tr('TVŮJ REALITNÍ MAJETEK','YOUR PROPERTY ASSETS')}</span><h3>{tr('Nemovitosti','Properties')}</h3></div><button className="primary" onClick={() => openAdd('property')}><Plus size={16}/> {tr('Přidat nemovitost','Add property')}</button></div><div className="cards-grid">{data.properties.map(x => <div className="data-card property-card-click" key={x.id} role="button" tabIndex={0} onClick={()=>openEditProperty(x)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openEditProperty(x);}}}><Building2/><h3>{x.name}</h3>{x.address && <small className="property-address">{x.address}</small>}{x.parcel && <small className="property-address">{tr('Parcela: ','Parcel: ')}{x.parcel}</small>}<small>{tr('Odhadovaná hodnota','Estimated value')}</small><b>{money(x.value)}</b><div className="mini-line"><span>{tr('Nájem / měsíc','Rent / month')}</span><strong>{money(x.rent)}</strong></div><div className="mini-line"><span>{tr('Dluh','Debt')}</span><strong>{money(x.debt)}</strong></div><small className="edit-hint">{tr('Klikni pro úpravu','Click to edit')}</small><button className="delete-link" onClick={e=>{e.stopPropagation();remove('properties', x.id)}}><Trash2 size={14}/> {tr('Odebrat','Remove')}</button></div>)}</div></section>}
      {(page === 'Úvěry' || page === 'Loans') && <section className="panel page-panel"><div className="panel-head"><div><span className="eyebrow">{tr('HYPOTÉKY A PŮJČKY','MORTGAGES AND LOANS')}</span><h3>{tr('Úvěry','Loans')}</h3></div><button className="primary" onClick={() => openAdd('loan')}><Plus size={16}/> {tr('Přidat úvěr','Add loan')}</button></div>{data.loans.length ? <div className="cards-grid">{data.loans.map(x => <div className="data-card loan-card-click" key={x.id} onClick={()=>{setSelectedLoan(x);setModal('loanDetail')}}><CreditCard/><h3>{x.name}</h3><small>{tr('Zbývající dluh','Remaining debt')}</small><b>{money(x.balance)}</b><div className="mini-line"><span>{tr('Měsíční splátka','Monthly payment')}</span><strong>{money(x.payment)}</strong></div><button className="delete-link" onClick={e=>{e.stopPropagation();remove('loans', x.id)}}><Trash2 size={14}/> {tr('Odebrat','Remove')}</button></div>)}</div> : <Empty text={tr('Zatím nemáš zadaný žádný úvěr.','No loans have been added yet.')}/>}</section>}
      {(page === 'Investice' || page === 'Investments') && <section className="panel page-panel investment-page"><div className="panel-head"><div><span className="eyebrow">{tr('PORTFOLIO A REZERVY','PORTFOLIO AND SAVINGS')}</span><h3>{tr('Investice a úspory','Investments and savings')}</h3></div><button className="primary" onClick={() => openAdd('investment')}><Plus size={16}/> {tr('Přidat investici','Add investment')}</button></div>
        <div className="investment-total"><div><span className="eyebrow">{tr('CELKOVÁ HODNOTA PORTFOLIA','TOTAL PORTFOLIO VALUE')}</span><strong>{money(investmentTotalCzk)}</strong><small>{formatCurrency(investmentTotalUsd,'USD')} {tr('orientační ekvivalent','estimated equivalent')}</small></div><div className="fx-status"><b>{tr('Přepočet měn','Currency conversion')}</b><span>1 USD = {formatCurrency(fxRates.USD,'CZK')}</span><span>1 EUR = {formatCurrency(fxRates.EUR,'CZK')}</span><span>1 GBP = {formatCurrency(fxRates.GBP,'CZK')}</span><small>{fxUpdatedAt ? tr('Kurzovní lístek ECB: ','ECB reference rates: ')+fxUpdatedAt : tr('Zobrazen orientační kurz – čekám na online kurz.','Indicative rates shown – waiting for live rates.')}</small></div></div>
        {investmentBrokers.length ? <><div className="investment-broker-grid">{investmentBrokers.map((group,index)=><div className="broker-panel" key={group.broker}><div className="broker-panel-head"><div><span className="eyebrow">{tr('SAMOSTATNÉ PORTFOLIO','SEPARATE PORTFOLIO')}</span><h3>{group.broker}</h3></div><a className={'broker-chip broker-brand-'+String(group.broker).toLowerCase().replace(/[^a-z0-9]+/g,'-')} href={brokerUrls[group.broker] || 'https://www.google.com/search?q='+encodeURIComponent(group.broker)} target='_blank' rel='noreferrer' title={tr('Otevřít oficiální web brokera v nové záložce','Open broker official website in a new tab')}>{group.broker} ↗</a></div><div className="broker-visual"><button type="button" className="investment-ring investment-ring-button" style={{background:'conic-gradient('+(index===0?'#d8b66d':'#65a7d8')+' '+group.share+'%,#26364b 0)'}} onClick={()=>setSelectedBroker(group.broker)} aria-label={tr('Otevřít detail portfolia ','Open portfolio details ')+group.broker} title={tr('Klikni pro detail portfolia','Click for portfolio details')}><div><b>{Math.round(group.share)}%</b><small>{tr('podíl portfolia','portfolio share')}</small></div></button><button type="button" className="broker-value broker-edit-value" onClick={()=>openEditInvestment(group.items[0])} title={tr('Kliknutím upravíš hodnotu portfolia','Click to edit portfolio value')}><strong>{money(group.totalCzk)}</strong><b>{formatCurrency(group.totalCzk/(fxRates.USD||1),'USD')}</b><small>{tr('Klikni pro úpravu částky','Click to edit amount')} ✎</small></button></div><div className="broker-bar"><i style={{width:Math.max(2,group.share)+'%',background:index===0?'#d8b66d':'#65a7d8'}}/></div><div className="broker-items">{group.items.map(item=><div className="broker-item" key={item.id}><div><b>{item.name}</b><small>{item.assetType || tr('Investice','Investment')}{item.symbol?' · '+item.symbol:''} · {group.broker} · {item.currency || 'CZK'}</small></div><div><strong>{formatCurrency(item.value,item.currency || 'CZK')}</strong><small>{money(Number(item.value||0)*(fxRates[item.currency||'CZK']||1))}</small></div><button className="delete-icon" title={tr('Upravit investici','Edit investment')} onClick={()=>openEditInvestment(item)}>✎</button><button className="delete-icon" title={tr('Odebrat investici','Remove investment')} onClick={()=>remove('investments',item.id)}><Trash2 size={15}/></button></div>)}</div></div>)}</div><div className="investment-chart"><div className="panel-head"><div><span className="eyebrow">{tr('VÝVOJ A SROVNÁNÍ','PERFORMANCE & COMPARISON')}</span><h3>{tr('Interaktivní graf portfolia','Interactive portfolio chart')}</h3><small>{tr('Klikni na křivku nebo hodnotu a uprav částku účtu.','Tap a line or account value to edit the amount.')}</small></div></div><div className="portfolio-line-chart">{investmentBrokers.map((group,index)=>{const vals=index===0?[30,34,32,39,37,44,42,49,47,56,53,64]:[24,27,25,32,31,36,35,42,40,47,45,54];const points=vals.map((v,i)=>({x:12+i*((476-12)/11),y:105-v*1.35}));const path=points.map((p,i)=>(i?'L':'M')+' '+p.x+' '+p.y).join(' ');return <button type="button" className="portfolio-line-series" key={group.broker} onClick={()=>openEditInvestment(group.items[0])} title={tr('Kliknutím upravíš hodnotu ','Click to edit ')+group.broker}><span className="line-series-label">{group.broker} · {money(group.totalCzk)}</span><svg viewBox="0 0 500 125" role="img" aria-label={tr('Modelový vývoj portfolia ','Simulated portfolio history ')+group.broker}><defs><linearGradient id={'portfolio-fill-'+index} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={index===0?'#d8b66d':'#65a7d8'} stopOpacity=".3"/><stop offset="100%" stopColor={index===0?'#d8b66d':'#65a7d8'} stopOpacity="0"/></linearGradient></defs><path d={path+' L 476 118 L 12 118 Z'} fill={'url(#portfolio-fill-'+index+')'}/><path className="portfolio-line-path" d={path} fill="none" stroke={index===0?'#e4bf70':'#70b9e8'} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>{points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={i===points.length-1?5:2.4} fill={index===0?'#f0d18a':'#9bd8ff'} className={i===points.length-1?'portfolio-line-dot':''}/>)}</svg><small>{tr('Modelový graf – klikni pro nastavení částky','Illustrative chart – click to set amount')}</small></button>})}</div><div className="chart-help">{tr('Částka se ukládá do vybraného brokera v jeho původní měně. Celkové portfolio se přepočítá do Kč.','The amount is saved to the selected broker in its original currency. Total portfolio is converted to CZK.')}</div></div></> : <Empty text={tr('Zatím nemáš zadané žádné investice.','No investments have been added yet.')}/>}
      </section>}
      {(page === 'Vozový park' || page === 'Vehicle fleet') && <section className='panel page-panel'><div className='panel-head'><div><span className='eyebrow'>{tr('EVIDENCE VOZIDEL','VEHICLE RECORDS')}</span><h3>{tr('Vozový park','Vehicle fleet')}</h3></div><button className='primary' onClick={()=>{setEditingId(null);setForm({name:'',make:'',model:'',engine:'',year:'',mileage:'',insurer:'',insuranceAmount:'',insuranceFrequency:'yearly',insuranceDate:'',insuranceValidUntil:'',vignetteValidUntil:'',motValidUntil:'',loanPayment:'',oilType:'',oilCapacityLiters:'',notes:''});setModal('car')}}><Plus size={16}/> {tr('Přidat vozidlo','Add vehicle')}</button></div><div className='cards-grid'>{(data.cars||[]).map(car=><div className='data-card property-card-click' key={car.id} role='button' tabIndex={0} onClick={()=>openEditCar(car)}><CarFront/><h3>{car.name||[car.make,car.model].filter(Boolean).join(' ')}</h3><small>{[car.year,car.engine].filter(Boolean).join(' · ')||tr('Základní údaje k doplnění','Vehicle details to be added')}</small><div className='mini-line'><span>{tr('Najeto','Mileage')}</span><strong>{car.mileage?Number(car.mileage).toLocaleString('cs-CZ')+' km':'—'}</strong></div><div className='mini-line'><span>{tr('Pojištění','Insurance')}</span><strong>{money(car.insuranceAmount)}</strong></div><div className='mini-line'><span>{tr('Pojišťovna','Insurer')}</span><strong>{car.insurer||'—'}</strong></div><div className='mini-line'><span>{tr('Další platba','Next payment')}</span><strong>{car.insuranceDate||'—'}</strong></div><div className='mini-line'><span>{tr('Dálniční známka do','Vignette until')}</span><strong>{car.vignetteValidUntil||'—'}</strong></div><div className='mini-line'><span>{tr('STK do','MOT until')}</span><strong>{car.motValidUntil||'—'}</strong></div><div className='mini-line'><span>{tr('Pojištění do','Insurance until')}</span><strong>{car.insuranceValidUntil||'—'}</strong></div><div className='car-actions'><button type='button' className='secondary' onClick={e=>{e.stopPropagation();openEditCar(car)}}>{tr('Upravit','Edit')}</button><button type='button' className='secondary' onClick={e=>{e.stopPropagation();exportCarCalendar(car)}}>{tr('Exportovat do kalendáře','Export calendar')}</button></div><button className='delete-link' onClick={e=>{e.stopPropagation();remove('cars',car.id)}}><Trash2 size={14}/> {tr('Odebrat','Remove')}</button></div>)}</div></section>}
      {(page === 'Nastavení' || page === 'Settings') && <section className="panel page-panel"><div className="panel-head"><div><span className="eyebrow">{tr('SPRÁVA A ZABEZPEČENÍ DAT','DATA MANAGEMENT AND SECURITY')}</span><h3>{tr('Nastavení SAFARIO','SAFARIO settings')}</h3></div></div><div className="settings-card"><div><b>{language==='en'?'App language':'Jazyk aplikace'}</b><p>{language==='en'?'Choose the SAFARIO interface language.':'Vyber jazyk rozhraní SAFARIO.'}</p></div><select value={language} onChange={e=>{setLanguage(e.target.value);localStorage.setItem('safario-language',e.target.value);}}><option value="cs">Čeština</option><option value="en">English</option></select></div><div className="settings-card"><div><b>{language==='en'?'Full data backup':'Záloha všech dat'}</b><p>{tr('Ulož si nemovitosti, pohyby, úvěry i investice do souboru. Zálohu můžeš později obnovit.','Save your properties, transactions, loans and investments to a file. You can restore this backup later.')}</p></div><button className="primary" onClick={exportBackup}>{tr('Stáhnout zálohu','Download backup')}</button></div><div className="settings-card"><div><b>{language==='en'?'Restore backup':'Obnovit ze zálohy'}</b><p>{tr('Načti dříve uložený soubor SAFARIO. Aktuální data v tomto zařízení budou nahrazena.','Load a previously saved SAFARIO file. The data on this device will be replaced.')}</p></div><input ref={importRef} className="backup-file" type="file" accept="application/json,.json" onChange={e => importBackup(e.target.files?.[0])}/><button className="secondary" onClick={() => importRef.current?.click()}>{tr('Vybrat zálohu','Choose backup')}</button></div><div className="settings-card"><div><b>{language==='en'?'App security – PIN':'Zabezpečení aplikace – PIN'}</b><p>{tr('Nastav čtyřmístný PIN. Po uzamčení se finanční údaje skryjí a znovu se načtou až po zadání PINu.','Set a four-digit PIN. Locking hides financial information until the PIN is entered again.')}</p></div><div className="pin-settings"><label className="pin-field"><span>{tr('Nový PIN','New PIN')}</span><input inputMode="numeric" maxLength="4" type="password" placeholder="••••" value={pinValue} onChange={e=>setPinValue(e.target.value.replace(/\D/g,'').slice(0,4))}/></label><label className="pin-field"><span>{tr('Potvrzení PINu','Confirm PIN')}</span><input inputMode="numeric" maxLength="4" type="password" placeholder="••••" value={pinConfirm} onChange={e=>setPinConfirm(e.target.value.replace(/\D/g,'').slice(0,4))}/></label><button className="primary" onClick={savePin}>{tr('Uložit PIN','Save PIN')}</button><div className="biometry-row"><div><b>{tr('Biometrické odemykání','Biometric unlock')}</b><small>{biometryAvailable ? tr('Otisk prstu / obličej je dostupný.','Fingerprint / face recognition is available.') : tr('Na tomto zařízení není biometrika dostupná nebo nejprve nastav PIN.','Biometrics are unavailable or you need to set a PIN first.')}</small></div>{biometryEnabled ? <button className="secondary" onClick={disableBiometry}>{tr('Vypnout','Disable')}</button> : <button className="secondary" disabled={!biometryAvailable || !localStorage.getItem("safario-pin-hash")} onClick={enableBiometry}>{tr('Zapnout','Enable')}</button>}</div>{pinError&&<small>{pinError}</small>}</div></div><div className="settings-card"><div><b>{(language==='en'?'App updates':'Aktualizace aplikace')+' · v'+APP_VERSION}</b><p>{tr('Aktuální verze SAFARIO je v','Current SAFARIO version is v')}{APP_VERSION}. {tr('Novou verzi ověříš a nainstaluješ zde v Nastavení. Číslo verze se při každé aktualizaci zvýší o 0,01.','Check and install new versions here in Settings. The version number increases by 0.01 with each update.')}</p>{updateStatus && <small className="update-status">{updateStatus}</small>}</div><div className="update-actions"><button className="secondary" onClick={checkForUpdate}>{tr('Zkontrolovat aktualizace','Check for updates')}</button>{apkUrl && <button className="primary" onClick={downloadUpdate}>{tr('Stáhnout aktualizaci','Download update')}</button>}<button className="secondary" onClick={reloadApp}>{tr('Obnovit aplikaci','Reload app')}</button></div></div><div className="settings-card danger-settings"><div><b>{tr('Vynulovat veškerá data','Clear all data')}</b><p>{tr('Odstraní všechny příjmy, výdaje, nemovitosti, úvěry, investice i vozidla z tohoto zařízení a cloudu.','Deletes all income, expenses, properties, loans, investments and vehicles from this device and the cloud.')}</p></div><button className="danger-button" onClick={resetAllData}><Trash2 size={15}/>{tr('Vymazat všechna data','Delete all data')}</button></div><div className="privacy-note">{tr('Soukromí: tvoje data se ukládají do účtu a po odemčení se znovu načtou. Zálohu uchovávej na bezpečném místě.','Privacy: your data is saved to your account and reloaded after unlocking. Keep backups in a safe place.')}</div></section>}
      <footer>SAFARIO <span>•</span> {tr('Verze '+appPackage.version,'Version '+appPackage.version)} <span>•</span> {tr('Tvoje finance. Tvoje kontrola.','Your finances. Your control.')}</footer>
    </main>
    <nav className="mobile-nav" aria-label={tr('Hlavní navigace','Main navigation')}>{nav.map(([label, Icon]) => <button key={label} className={page === label ? 'selected' : ''} onClick={() => setPage(label)}><Icon size={19}/><span>{label === (language==='en'?'Properties':'Nemovitosti') ? tr('Majetek','Assets') : label}</span></button>)}</nav>
    {activeTile && <div className="modal-backdrop" onClick={() => setActiveTile('')}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><h2>{({mortgages:tr('Hypotéky','Mortgages'),work:tr('Příjem ze zaměstnání','Employment income'),otherExpenses:tr('Ostatní výdaje','Other expenses'),otherIncome:tr('Ostatní příjmy','Other income'),addOther:tr('Přidat další položku','Add another item')})[activeTile] || (data.customGroups||[]).find(g=>g.id===activeTile)?.name || tr('Samostatná složka','Separate category')}</h2><button className="icon-button" onClick={() => setActiveTile('')}><X/></button></div>
      {activeTile==='addOther' && <><p>{tr('Přidej příjem nebo výdaj. Po uložení se zobrazí jako vlastní čtvereček v přehledu.','Add income or expense. After saving, it will appear as its own tile in the overview.')}</p><div className="quick-add-actions"><button className="income-action" onClick={()=>{setForm({title:'',amount:'',type:'income',group:'otherIncome',createCustomGroup:true,category:'',date:new Date().toISOString().slice(0,10)});setEditingId(null);setActiveTile('');setModal('transaction')}}><Plus size={16}/> {tr('Přidat příjem','Add income')}</button><button className="expense-action" onClick={()=>{setForm({title:'',amount:'',type:'expense',group:'otherExpenses',createCustomGroup:true,category:'',date:new Date().toISOString().slice(0,10)});setEditingId(null);setActiveTile('');setModal('transaction')}}><Plus size={16}/> {tr('Přidat výdaj','Add expense')}</button></div></>}
      {activeTile==='mortgages' && <><p>{tr('Pravidelné měsíční splátky hypoték. Jejich součet se odečítá od příjmu z práce.','Regular monthly mortgage payments. Their total is deducted from employment income.')}</p>{data.loans.map(x=><div className="transaction loan-row-click" key={x.id} onClick={()=>{setSelectedLoan(x);setActiveTile('');setModal('loanDetail')}}><div className="transaction-info"><b>{x.name}</b><small>{tr('Zůstatek:','Balance:')} {money(x.balance)}</small></div><strong className="red">{money(x.payment)}{tr('/měs.','/month')}</strong><button className="delete-icon" title={tr('Upravit','Edit')} onClick={e=>{e.stopPropagation();setForm({...x});setEditingId(x.id);setActiveTile('');setModal('loan')}}>✎</button><button className="delete-icon" onClick={e=>{e.stopPropagation();remove('loans',x.id)}}><Trash2 size={15}/></button></div>)}<button className="primary submit" onClick={()=>{setActiveTile('');openAdd('loan')}}><Plus size={16}/> {tr('Přidat hypotéku','Add mortgage')}</button></>}
      {activeTile!=='mortgages' && activeTile!=='addOther' && <><p>{activeTile==='work'?'Příjem ze zaměstnání. Název zdroje můžeš kdykoliv upravit.':activeTile==='otherExpenses'?'Pravidelné výdaje: XTB, telefon, platby za byty a další.':activeTile==='otherIncome'?'Nájmy, podnájmy, podnikání a další příjmy.':(data.customGroups||[]).find(g=>g.id===activeTile)?.name || 'Samostatná složka.'}</p>
      <ProgressMeter label={activeTile==='otherExpenses'?tr('Dosavadní výdaje','Current expenses'):tr('Dosavadní příjmy','Current income')} value={data.transactions.filter(x=>x.group===activeTile).reduce((s,x)=>s+Number(x.amount||0),0)} tone={activeTile==='otherExpenses'?'expense':'income'}/><RotaryAdjust mode={(activeTile==='otherExpenses'||(data.customGroups||[]).find(g=>g.id===activeTile)?.type==='expense')?'otherExpenses':'otherIncome'} label={(activeTile==='otherExpenses'||(data.customGroups||[]).find(g=>g.id===activeTile)?.type==='expense')?'Výdajové kolečko':'Příjmové kolečko'} onCommit={amount=>{const custom=(data.customGroups||[]).find(g=>g.id===activeTile);const isExpense=activeTile==='otherExpenses'||custom?.type==='expense';setForm({title:'',amount:String(amount),type:isExpense?'expense':'income',group:activeTile,category:'',date:new Date().toISOString().slice(0,10)});setEditingId(null);setModal('transaction');}}/>
      {data.transactions.filter(x=>x.group===activeTile).map(x=><div className="transaction" key={x.id}><div className="transaction-info"><b>{x.title}</b><small>{x.category||tr('Ostatní','Other')}</small></div><strong className={x.type==='income'?'green':'red'}>{Number(x.amount)<0?'−':'+'}{money(Math.abs(Number(x.amount)))}</strong><button className="delete-icon" title="Upravit" onClick={()=>{setForm({...x});setEditingId(x.id);setActiveTile('');setModal('transaction')}}>✎</button><button className="delete-icon" onClick={()=>remove('transactions',x.id)}><Trash2 size={15}/></button></div>)}<button className="primary submit" onClick={()=>{setForm({date:new Date().toISOString().slice(0,10),type:(activeTile==='otherExpenses'||(data.customGroups||[]).find(g=>g.id===activeTile)?.type==='expense')?'expense':'income',group:activeTile});setModal('transaction');setActiveTile('')}}><Plus size={16}/> {tr('Přidat položku','Add item')}</button></>}
    </div></div>}
    <input ref={ocrInputRef} className="hidden-document-input" type="file" accept="image/*,application/pdf" capture="environment" onChange={e=>readPortfolioDocument(e.target.files?.[0])}/>
    {selectedBroker && <div className="modal-backdrop broker-detail-backdrop" onClick={()=>setSelectedBroker(null)}><div className="modal broker-detail-modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{tr('ROZLOŽENÍ INVESTIC','PORTFOLIO BREAKDOWN')}</span><h2>{selectedBroker}</h2></div><button type="button" className="icon-button" onClick={()=>setSelectedBroker(null)}><X/></button></div>{(()=>{const chosen=investmentBrokers.find(x=>x.broker===selectedBroker);if(!chosen)return null;return <><div className="broker-detail-summary"><div className="investment-ring broker-detail-ring" style={{background:'conic-gradient(#d8b66d '+chosen.share+'%,#26364b 0)'}}><div><b>{Math.round(chosen.share)}%</b><small>{tr('podíl celkem','of total')}</small></div></div><div><strong>{money(chosen.totalCzk)}</strong><small>{tr('Hodnota portfolia v Kč','Portfolio value in CZK')}</small><b>{formatCurrency(chosen.totalCzk/(fxRates.USD||1),'USD')}</b></div></div><h3 className="broker-detail-heading">{tr('Podíl jednotlivých brokerů','Share by broker')}</h3>{investmentBrokers.map((g,i)=><div className="broker-share-row" key={g.broker}><div><b>{g.broker}</b><small>{money(g.totalCzk)}</small></div><div className="broker-share-track"><i style={{width:Math.max(0,Math.min(100,g.share))+'%',background:i===0?'#d8b66d':'#65a7d8'}}/></div><strong>{g.share.toFixed(1)} %</strong></div>)}<h3 className="broker-detail-heading">{tr('Položky v portfoliu','Portfolio holdings')}</h3>{chosen.items.map(item=><div className="broker-detail-item" key={item.id}><div><b>{item.name}</b><small>{item.assetType||tr('Investice','Investment')}{item.symbol?' · '+item.symbol:''} · {item.currency||'CZK'}</small></div><strong>{formatCurrency(item.value,item.currency||'CZK')}</strong></div>)}<button type="button" className="primary submit" onClick={()=>{setSelectedBroker(null);openEditInvestment(chosen.items[0]);}}>{tr('Upravit hodnotu portfolia','Edit portfolio value')}</button></>})()}</div></div>}
    {modal && <div className="modal-backdrop" onClick={() => setModal('')}><form className="modal" onSubmit={submit} onClick={e => e.stopPropagation()}><div className="modal-head"><h2>{editingId ? (modal === 'investment' ? tr('Upravit portfolio','Edit portfolio') : modal === 'property' ? tr('Upravit nemovitost','Edit property') : modal === 'loan' ? tr('Upravit úvěr','Edit loan') : modal === 'car' ? tr('Upravit vozidlo','Edit vehicle') : tr('Upravit položku','Edit record')) : modal === 'transaction' ? tr('Nový finanční pohyb','New transaction') : modal === 'newGroup' ? tr('Nová složka','New category') : modal === 'property' ? tr('Nová nemovitost','New property') : modal === 'loan' ? tr('Nový úvěr','New loan') : modal === 'car' ? tr('Nové vozidlo','New vehicle') : modal === 'loanDetail' ? tr('Detail hypotéky','Mortgage details') : tr('Nová investice','New investment')}</h2><button type="button" className="icon-button" onClick={() => setModal('')}><X/></button></div>
      {modal === 'newGroup' && <><Field label={tr('Název nové složky','New category name')} name="name" form={form} setForm={setForm} required/><label>{tr('Typ složky','Category type')}<select value={form.type||'income'} onChange={e=>setForm({...form,type:e.target.value})}><option value="income">{tr('Příjem','Income')}</option><option value="expense">{tr('Výdaj','Expense')}</option></select></label></>}
      {modal === 'transaction' && <><Field label={tr('Název','Name')} name="title" form={form} setForm={setForm} required/><Field label={tr('Částka (Kč)','Amount (CZK)')} name="amount" type="number" form={form} setForm={setForm} required/><label>{tr('Typ','Type')}<select value={form.type || 'expense'} onChange={e => setForm({...form,type:e.target.value,group:e.target.value === 'income' ? (form.group === 'work' ? 'work' : 'otherIncome') : 'otherExpenses'})}><option value="income">{tr('Příjem','Income')}</option><option value="expense">{tr('Výdaj','Expense')}</option></select></label><Field label={form.type === "income" ? tr('Zaměstnavatel / zdroj příjmu','Employer / income source') : tr('Kategorie výdaje','Expense category')} name="category" form={form} setForm={setForm}/>{form.type === 'income' && <label>{tr('Zařadit příjem do','Income category')}<select value={form.group || 'otherIncome'} onChange={e=>setForm({...form,group:e.target.value})}><option value="work">{tr('Příjem ze zaměstnání','Employment income')}</option><option value="otherIncome">{tr('Ostatní příjmy','Other income')}</option></select></label>}<Field label={tr('Datum','Date')} name="date" type="date" form={form} setForm={setForm}/></>}
      {modal === 'property' && <><Field label={tr('Název nemovitosti','Property name')} name="name" form={form} setForm={setForm} required/><Field label={tr('Adresa','Address')} name="address" form={form} setForm={setForm}/><Field label={tr('Parcelní číslo','Parcel number')} name="parcel" form={form} setForm={setForm}/><Field label={tr('Odhadovaná hodnota (Kč)','Estimated value (CZK)')} name="value" type="number" form={form} setForm={setForm}/><Field label={tr('Nájem za měsíc (Kč)','Monthly rent (CZK)')} name="rent" type="number" form={form} setForm={setForm}/><Field label={tr('Dluh k nemovitosti (Kč)','Property debt (CZK)')} name="debt" type="number" form={form} setForm={setForm}/><label>{tr('Odkaz na katastr nemovitostí','Land registry search')}<a href="https://nahlizenidokn.cuzk.gov.cz/" target="_blank" rel="noreferrer">Otevřít Nahlížení do katastru ČÚZK</a></label></>}
      {modal === 'car' && <><Field label={tr('Název vozidla','Vehicle name')} name='name' form={form} setForm={setForm} required/><Field label={tr('Značka','Make')} name='make' form={form} setForm={setForm}/><Field label={tr('Model','Model')} name='model' form={form} setForm={setForm}/><Field label={tr('Motor','Engine')} name='engine' form={form} setForm={setForm}/><Field label={tr('Rok výroby','Year')} name='year' type='number' form={form} setForm={setForm}/><Field label={tr('Najeté kilometry','Mileage (km)')} name='mileage' type='number' form={form} setForm={setForm}/><Field label={tr('Pojišťovna','Insurer')} name='insurer' form={form} setForm={setForm}/><Field label={tr('Částka pojištění (Kč)','Insurance amount (CZK)')} name='insuranceAmount' type='number' form={form} setForm={setForm}/><Field label={tr('Měsíční splátka úvěru na auto (Kč)','Monthly car loan payment (CZK)')} name='loanPayment' type='number' form={form} setForm={setForm}/><Field label={tr('Předepsaný typ motorového oleje','Specified engine oil type')} name='oilType' form={form} setForm={setForm}/><Field label={tr('Množství oleje při výměně (l)','Oil refill quantity (L)')} name='oilCapacityLiters' type='number' form={form} setForm={setForm}/><small className='fx-form-note'>{tr('Údaje ověř podle přesného roku, kódu motoru a databáze výrobce.','Verify using the exact year, engine code and manufacturer database.')}</small><a className='oil-database-link' href='https://oileyes.com/' target='_blank' rel='noreferrer'>Databáze oleje podle vozidla ↗</a><label>{tr('Frekvence placení','Payment frequency')}<select value={form.insuranceFrequency||'yearly'} onChange={e=>setForm({...form,insuranceFrequency:e.target.value})}><option value='yearly'>{tr('Jednou ročně','Annually')}</option><option value='half-yearly'>{tr('Jednou za půl roku','Every 6 months')}</option><option value='quarterly'>{tr('Čtvrtletně','Quarterly')}</option><option value='monthly'>{tr('Měsíčně','Monthly')}</option></select></label><Field label={tr('Datum další platby pojištění','Next insurance payment date')} name='insuranceDate' type='date' form={form} setForm={setForm}/><Field label={tr('Platnost pojištění do','Insurance valid until')} name='insuranceValidUntil' type='date' form={form} setForm={setForm}/><Field label={tr('Platnost dálniční známky do','Highway vignette valid until')} name='vignetteValidUntil' type='date' form={form} setForm={setForm}/><Field label={tr('Platnost technické kontroly (STK) do','MOT inspection valid until')} name='motValidUntil' type='date' form={form} setForm={setForm}/><small className='fx-form-note'>{tr('Upozornění se připraví 14 dní před koncem platnosti. Po uložení vyexportuj termíny do Google Kalendáře.','Reminders are prepared 14 days before expiry. After saving, export dates to Google Calendar.')}</small><label>{tr('Poznámky','Notes')}<textarea value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})} rows='3'/></label></>}
      {modal === 'loan' && <><div className="document-import-row"><button type="button" className="secondary document-import-button" onClick={()=>ocrInputRef.current?.click()}><Camera size={17}/><FileUp size={16}/>{tr('Načíst údaje z fotky nebo PDF','Read data from photo or PDF')}</button></div><Field label={tr('Název úvěru','Loan name')} name="name" form={form} setForm={setForm} required/><Field label={tr('Zbývající dluh (Kč)','Remaining debt (CZK)')} name="balance" type="number" form={form} setForm={setForm}/><Field label={tr('Původní výše úvěru (Kč)','Original loan amount (CZK)')} name="originalAmount" type="number" form={form} setForm={setForm}/><Field label={tr('Měsíční splátka (Kč)','Monthly payment (CZK)')} name="payment" type="number" form={form} setForm={setForm}/><Field label={tr('Úroková sazba (%)','Interest rate (%)')} name="interestRate" type="number" form={form} setForm={setForm}/><Field label={tr('Datum další splátky','Next payment date')} name="nextPaymentDate" type="date" form={form} setForm={setForm}/><label>{tr('Přiřadit k nemovitosti','Link to property')}<select value={form.propertyId || ''} onChange={e=>setForm({...form,propertyId:e.target.value})}><option value="">{tr('Bez přiřazení','Not linked')}</option>{data.properties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label></>}
      {modal === 'investment' && <><div className="document-import-row"><button type="button" className="secondary document-import-button" onClick={()=>ocrInputRef.current?.click()}><Camera size={17}/><FileUp size={16}/>{tr('Nahrát výpis / fotku / screenshot','Upload statement / photo / screenshot')}</button></div><Field label={tr('Název akcie / ETF / investice','Stock / ETF / investment name')} name="name" form={form} setForm={setForm} required/><Field label={tr('Ticker / symbol (např. AAPL, MSFT, VWCE)','Ticker / symbol (e.g. AAPL, MSFT, VWCE)')} name="symbol" form={form} setForm={setForm}/><label>{tr('Typ investice','Investment type')}<select value={form.assetType || 'Akcie'} onChange={e=>setForm({...form,assetType:e.target.value})}><option>Akcie</option><option>ETF</option><option>Fond</option><option>Krypto</option><option>Hotovost</option><option>Jiné</option></select></label><label>{tr('Investiční platforma','Investment platform')}<select value={form.broker || 'XTB'} onChange={e=>setForm({...form,broker:e.target.value})}>{['XTB','eToro','Interactive Brokers','Trading 212','DEGIRO','Fio e-Broker','Patria Finance','Saxo','Revolut','Robinhood',...(form.broker && !['XTB','eToro','Interactive Brokers','Trading 212','DEGIRO','Fio e-Broker','Patria Finance','Saxo','Revolut','Robinhood','Ostatní'].includes(form.broker)?[form.broker]:[])].map(broker=><option key={broker}>{broker}</option>)}<option>Ostatní</option></select></label>{form.broker==='Ostatní'&&<Field label={tr('Název investiční platformy','Investment platform name')} name='brokerOther' form={form} setForm={setForm}/>}<label>{tr('Měna portfolia','Portfolio currency')}<select value={form.currency || 'USD'} onChange={e=>setForm({...form,currency:e.target.value})}><option value="USD">USD – americký dolar</option><option value="EUR">EUR – euro</option><option value="GBP">GBP – britská libra</option><option value="CZK">CZK – česká koruna</option></select></label><Field label={tr('Aktuální hodnota v původní měně','Current value in original currency')} name="value" type="number" form={form} setForm={setForm} required/><Field label={tr('Pravidelná měsíční investice (Kč)','Monthly contribution (CZK)')} name="monthlyContribution" type="number" form={form} setForm={setForm}/><Field label={tr('Investovat pravidelně od měsíce','Recurring investment starting month')} name="monthlyContributionFrom" type="month" form={form} setForm={setForm}/><small className="fx-form-note">{tr('Vklad se automaticky připíše do ostatních výdajů každý měsíc od zvoleného měsíce včetně minulých měsíců. Při změně částky se přepočítá celá historie.','The contribution is automatically posted to other expenses every month from the selected month, including past months. Changing the amount recalculates the history.')}</small><small className="fx-form-note">{tr('Hodnota se automaticky přepočítá do Kč podle aktuálního kurzu.','The value is automatically converted to CZK using the current exchange rate.')}</small></>}
      {modal === 'loanDetail' && selectedLoan && <div className="loan-detail">
        <div className="loan-ring" style={{'--paid': Math.max(0,Math.min(100,(1-(Number(selectedLoan.balance||0)/Math.max(1,Number(selectedLoan.originalAmount||selectedLoan.balance||1))))*100))+'%'}}><div><small>{tr('ZBÝVÁ DOPLATIT','REMAINING')}</small><b>{money(selectedLoan.balance)}</b></div></div>
        <div className="loan-detail-grid"><div><small>{tr('Další splátka','Next payment')}</small><b>{money(selectedLoan.payment)}</b></div><div><small>{tr('Datum splátky','Due date')}</small><b>{selectedLoan.nextPaymentDate ? new Date(selectedLoan.nextPaymentDate+'T12:00:00').toLocaleDateString(language==='en'?'en-GB':'cs-CZ') : tr('Není zadáno','Not set')}</b></div><div><small>{tr('Úroková sazba','Interest rate')}</small><b>{selectedLoan.interestRate ? selectedLoan.interestRate+' %' : tr('Není zadána','Not set')}</b></div></div>
        <div className="document-import-row"><button type="button" className="secondary document-import-button" onClick={()=>{setModal('loan');setEditingId(selectedLoan.id);setForm({...selectedLoan});setOcrText('');setOcrStatus('');}}><Camera size={17}/>{tr('Načíst z fotky nebo dokumentu','Read from photo or document')}</button></div>
        <button type="button" className="primary submit" onClick={()=>{setForm({...selectedLoan});setEditingId(selectedLoan.id);setSelectedLoan(null);setModal('loan')}}>{tr('Upravit úvěr','Edit loan')}</button>
      </div>}
      {ocrStatus && <div className="ocr-review"><b>{ocrStatus}</b>{ocrText && <details><summary>{tr('Zobrazit rozpoznaný text a zkontrolovat','Show and review recognized text')}</summary><textarea value={ocrText} onChange={e=>setOcrText(e.target.value)} rows={6}/></details>}</div>}
      {modal !== 'loanDetail' && <button className="primary submit" type="submit">{editingId && modal==='investment' ? tr('Uložit změnu','Save changes') : tr('Uložit záznam','Save record')}</button>}</form></div>}
  </div>;
}

function RotaryAdjust({ label, mode, onCommit }) {
  const [amount, setAmount] = useState(0);
  const [manualAmount, setManualAmount] = useState('');
  const [held, setHeld] = useState(false);
  const [angle, setAngle] = useState(0);
  const knobRef = useRef(null);
  const lastAngleRef = useRef(null);
  const accumulatedRef = useRef(0);
  const heldRef = useRef(false);
  const pointerIdRef = useRef(null);
  const cleanupRef = useRef(null);
  const isExpense = mode === 'otherExpenses' || mode === 'expense';

  const angleAt = (event) => {
    const rect = knobRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    // 0° is at 12 o'clock; positive values increase clockwise.
    let degrees = Math.atan2(dx, -dy) * 180 / Math.PI;
    if (degrees > 180) degrees -= 360;
    if (degrees < -180) degrees += 360;
    return degrees;
  };

  const stopTracking = () => {
    cleanupRef.current?.();
    cleanupRef.current = null;
  };

  const finish = (event, cancelled = false) => {
    if (!heldRef.current) return;
    if (event && event.pointerId !== undefined && event.pointerId !== pointerIdRef.current) return;
    stopTracking();
    const finalAmount = Math.round(accumulatedRef.current / 4) * 100;
    const shouldCommit = !cancelled && finalAmount >= 100;
    // The dial returns to its original color after each confirmed entry.
    heldRef.current = false;
    pointerIdRef.current = null;
    lastAngleRef.current = null;
    accumulatedRef.current = 0;
    setHeld(false);
    setAmount(0);
    setAngle(0);
    if (shouldCommit) onCommit(finalAmount);
  };

  const start = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (heldRef.current) return;
    event.preventDefault();
    stopTracking();
    pointerIdRef.current = event.pointerId;
    lastAngleRef.current = angleAt(event);
    accumulatedRef.current = 0;
    heldRef.current = true;
    setHeld(true);
    setAngle(0);
    setAmount(0);

    const handleMove = (moveEvent) => {
      if (!heldRef.current || moveEvent.pointerId !== pointerIdRef.current) return;
      moveEvent.preventDefault();
      const nextAngle = angleAt(moveEvent);
      let delta = nextAngle - lastAngleRef.current;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      // Clockwise adds; counter-clockwise reverses the same turn, never below zero.
      accumulatedRef.current = Math.max(0, accumulatedRef.current + delta);
      lastAngleRef.current = nextAngle;
      const nextAmount = Math.round(accumulatedRef.current / 4) * 100;
      setAngle(accumulatedRef.current % 360);
      setAmount(nextAmount);
    };
    const handleUp = (upEvent) => finish(upEvent, false);
    const handleCancel = (cancelEvent) => finish(cancelEvent, true);
    const handleBlur = () => finish(null, true);
    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('blur', handleBlur);
    cleanupRef.current = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('blur', handleBlur);
    };
  };

  useEffect(() => () => {
    stopTracking();
    heldRef.current = false;
  }, []);

  const sweep = Math.min(359.9, Math.max(0, angle % 360));
  // Fill the dial progressively to 50,000 Kč; confirmation resets the preview.
  const wheelProgress = Math.min(1, amount / 50000);
  const blendColor = (from, to, amount) => {
    const a = from.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16));
    const b = to.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16));
    return '#' + a.map((value, index) => Math.round(value + (b[index] - value) * amount).toString(16).padStart(2, '0')).join('');
  };
  const wheelBorder = blendColor('#3979ad', '#e7b85e', wheelProgress);
  const wheelHighlight = blendColor('#4d91c5', '#ffe6a0', wheelProgress);
  const wheelShade = blendColor('#153653', '#69451f', wheelProgress);
  const wheelInset = blendColor('#102b43', '#513716', wheelProgress);
  const wheelGlow = blendColor('#246a9b', '#e3ad4d', wheelProgress);
  const outerTrack = blendColor('#4b91c5', '#e2b45e', wheelProgress);
  const innerTrack = blendColor('#8ab9dc', '#ffe0a0', wheelProgress);
  const endRadians = (-90 + sweep) * Math.PI / 180;
  const endX = 50 + 36 * Math.cos(endRadians);
  const endY = 50 + 36 * Math.sin(endRadians);
  const arcPath = sweep < 0.1 ? '' : `M 50 14 A 36 36 0 ${sweep > 180 ? 1 : 0} 1 ${endX} ${endY}`;
  const outerRadians = (90 + sweep) * Math.PI / 180;
  const outerX = 50 + 46 * Math.cos(outerRadians);
  const outerY = 50 + 46 * Math.sin(outerRadians);
  const outerArc = sweep < 0.1 ? '' : `M 50 96 A 46 46 0 ${sweep > 180 ? 1 : 0} 1 ${outerX} ${outerY}`;

  return <div className='rotary-adjust'>
    <b>{label}</b>
    <p>{isExpense ? tr('Otáčej doprava pro přidání výdaje. Otočením zpět částku snižuješ.','Turn clockwise to add an expense. Turn back to reduce it.') : tr('Otáčej doprava pro přidání příjmu. Otočením zpět částku snižuješ.','Turn clockwise to add income. Turn back to reduce it.')}</p>
    <button ref={knobRef} type='button' className={held?'rotary-knob held':'rotary-knob'} style={{borderColor:wheelBorder,background:`radial-gradient(circle at 35% 28%, ${wheelHighlight}, ${wheelShade} 68%)`,boxShadow:`inset 0 0 0 3px ${wheelInset}, 0 8px 28px #0007, 0 0 ${10 + wheelProgress * 18}px ${wheelGlow}`}} onPointerDown={start} aria-label={tr('Podrž kolečko a otáčej prstem nebo myší','Hold the dial and rotate with your finger or mouse')}>
      <svg className='rotary-track' viewBox='0 0 100 100' aria-hidden='true'>
        <circle cx='50' cy='50' r='46' fill='none' stroke={outerTrack} strokeWidth='2' opacity={0.55 + wheelProgress * 0.35}/>
        <circle cx='50' cy='50' r='42' fill='none' stroke={innerTrack} strokeWidth='1.5' opacity={0.55 + wheelProgress * 0.4}/>
        {sweep > 0.1 && <path d={outerArc} fill='none' stroke={outerTrack} strokeWidth='2.5' strokeLinecap='round' opacity={0.24 + wheelProgress * 0.5}/>}
        {sweep > 0.1 && <path d={arcPath} fill='none' stroke={blendColor('#e5b85f', '#fff0bd', wheelProgress)} strokeWidth='4.5' strokeLinecap='round'/>}
        {held && <circle cx={endX} cy={endY} r='3.2' fill='#fff0b3' stroke='#ffd875' strokeWidth='1.5'/>}
        <circle cx='50' cy='14' r='2' fill={blendColor('#73859b', '#f5d992', wheelProgress)} opacity='.85'/>
      </svg>
      <strong>{amount===0?'0 Kč':(isExpense?'−':'+')+money(amount)}</strong>
      <small>{held?tr('Otáčej…','Rotate…'):tr('Podrž a otáčej','Hold and rotate')}</small>
    </button>
    <div className="rotary-manual-entry"><label>{tr('Nebo zadej částku ručně (Kč)','Or enter amount manually (CZK)')}<input type="number" min="1" step="1" value={manualAmount} onChange={e=>setManualAmount(e.target.value)} placeholder="Např. 15000"/></label><button type="button" className="primary" disabled={!Number(manualAmount)||Number(manualAmount)<1} onClick={()=>{const value=Math.round(Number(manualAmount));setManualAmount('');onCommit(value);}}>{tr('Použít zadanou částku','Use entered amount')}</button></div>
    <small className='rotary-hint'>{tr('Pohyb sleduje kurzor i mimo kolečko. Po uvolnění doplníš údaje a potvrdíš uložení.','Tracking continues outside the dial. Release to complete the details and confirm saving.')}</small>
  </div>;
}

function Stat({ label, value, icon: Icon, note }) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><Icon size={18}/></div><b>{value}</b><small>{note}</small></div>; }
function Field({ label, name, type='text', form, setForm, required=false }) { const numeric=type==='number'; const date=type==='date'; return <label className={numeric?'field-number-label':date?'field-date-label':''}>{label}{numeric ? <span className="number-field-wrap"><input required={required} type="number" value={form[name] ?? ''} onChange={e => setForm({...form,[name]:e.target.value})}/><span className="number-stepper"><button type="button" className="step-add" aria-label="Přidat částku" title="Přidat částku" onClick={()=>setForm({...form,[name]:String((Number(form[name])||0)+1)})}><Plus size={14}/></button><button type="button" className="step-subtract" aria-label="Ubrat částku" title="Ubrat částku" onClick={()=>setForm({...form,[name]:String(Math.max(0,(Number(form[name])||0)-1))})}><Minus size={14}/></button></span></span> : date ? <span className="date-picker-wrap"><input required={required} type="date" value={form[name] || ''} onChange={e=>setForm({...form,[name]:e.target.value})} onClick={e=>{try{e.currentTarget.showPicker?.();}catch{}}}/><button type="button" className="date-picker-trigger" aria-label="Otevřít kalendář" onClick={e=>{const input=e.currentTarget.previousElementSibling;try{input.showPicker?.();}catch{input.focus();}}}>Kalendář</button></span> : <input required={required} type={type} value={form[name] ?? ''} onChange={e => setForm({...form,[name]:e.target.value})}/>}</label>; }
function Empty({ text }) { return <div className="empty"><PiggyBank size={28}/><p>{text}</p></div>; }
function ProgressMeter({ label, value, tone = 'income' }) {
  const amount = Math.max(0, Number(value) || 0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let frame;
    let start = null;
    const duration = 700;
    const animate = timestamp => {
      if (start === null) start = timestamp;
      const progress = Math.min(1, (timestamp - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShown(Math.round(amount * eased));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    setShown(0);
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [amount]);
  const percent = Math.min(100, shown / 300000 * 100);
  return <div className={'money-meter '+tone}>
    <div className="money-meter-head"><span>{label}</span><strong>{money(shown)}</strong></div>
    <div className="money-meter-track" role="progressbar" aria-valuemin="0" aria-valuemax="300000" aria-valuenow={Math.min(300000, shown)}><i style={{width:percent+'%'}}/></div>
    <div className="money-meter-scale"><span>0 Kč</span><span>{tr('Cíl 300 000 Kč','Scale 300,000 CZK')}{amount>300000?' · '+tr('nad limitem','above scale'):''}</span><span>300 000 Kč</span></div>
  </div>;
}
function Transactions({ items, onDelete }) { return items.length ? <div className="transactions">{items.map(x => <div className="transaction" key={x.id}><div className={'transaction-icon '+x.type}>{x.type === 'income' ? <ArrowDownRight/> : <ArrowUpRight/>}</div><div className="transaction-info"><b>{x.title}</b><small>{x.category || tr('Ostatní','Other')} · {x.date || tr('Bez data','No date')}</small></div><strong className={x.type === 'income' ? 'green' : 'red'}>{Number(x.amount)<0?'−':(x.type === 'income' ? '+' : '−')}{money(Math.abs(Number(x.amount)))}</strong><button className="delete-icon" title={tr('Smazat','Delete')} onClick={() => onDelete(x.id)}><Trash2 size={15}/></button></div>)}</div> : <Empty text={tr('Zatím tu nejsou žádné pohyby. Přidej první záznam.','There are no transactions yet. Add your first record.')}/>; }


export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState(() => localStorage.getItem('safario-last-email') || '');
  const [displayName, setDisplayName] = useState(() => localStorage.getItem('safario-last-name') || '');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [startupStep, setStartupStep] = useState(0);
  useEffect(() => {
    const introTimer = window.setTimeout(() => setIntroDone(true), 1800);
    const stageTimer = window.setInterval(() => setStartupStep((step) => Math.min(step + 1, 3)), 520);
    return () => { window.clearTimeout(introTimer); window.clearInterval(stageTimer); };
  }, []);
  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    let mounted = true;
    // Never leave the startup splash visible indefinitely if the auth service is slow.
    const authTimeout = window.setTimeout(() => {
      if (mounted) {
        setAuthError('Ověření přihlášení trvá příliš dlouho. Zkontroluj připojení a přihlas se znovu.');
        setAuthLoading(false);
      }
    }, 5000);
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error) setAuthError('Relaci přihlášení se nepodařilo načíst. Přihlas se znovu.');
      // SAFARIO always starts signed out. A user must authenticate after every app launch.
      if (!mounted) return;
      setSession(data?.session || null);
      window.clearTimeout(authTimeout);
      setAuthLoading(false);
    }).catch(() => { if (mounted) { window.clearTimeout(authTimeout); setSession(null); setAuthLoading(false); setAuthError('Nepodařilo se ověřit přihlášení.'); } });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
      setAuthLoading(false);
    });
    return () => { mounted = false; window.clearTimeout(authTimeout); listener.subscription.unsubscribe(); };
  }, []);
  const submitAuth = async (event) => {
    event.preventDefault(); setBusy(true); setAuthError('');
    try {
      if (authMode === 'signup' && password !== passwordConfirm) { setAuthError(tr('Hesla se neshodují. Zkontroluj obě pole.','Passwords do not match. Check both fields.')); setBusy(false); return; }
      localStorage.setItem('safario-last-email', email.trim());
      if (authMode === 'signup') localStorage.setItem('safario-last-name', displayName.trim());
      const result = authMode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { full_name: displayName.trim() } } });
      if (result.error) setAuthError(result.error.message);
      else if (authMode === 'login') { const savedName = result.data.user?.user_metadata?.full_name; if (savedName) { localStorage.setItem('safario-last-name', savedName); setDisplayName(savedName); } }
      else if (authMode === 'signup' && !result.data.session) setAuthError('Účet je vytvořen. Potvrď e-mail a potom se přihlas.');
    } catch (error) { setAuthError(error?.message || 'Přihlášení se nepodařilo. Zkus to znovu.'); }
    finally { setBusy(false); }
  };
  const resetPassword = async () => {
    if (!email.trim()) { setAuthError('Nejdřív zadej svůj e-mail.'); return; }
    setBusy(true); setAuthError(''); setResetSent(false);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
      if (error) throw error;
      setResetSent(true);
    } catch (error) { setAuthError(error?.message || 'E-mail pro obnovu hesla se nepodařilo odeslat.'); }
    finally { setBusy(false); }
  };
  if (!introDone || (supabase && authLoading)) return (
    <div className='safario-splash'>
      <div className='startup-scene'>
        <div className='splash-full-logo'>
          <img src={import.meta.env.BASE_URL + 'safario-logo.svg'} alt='SAFARIO' />
        </div>
        <div className='startup-copy'>
          <div className='startup-particles' aria-hidden='true'><i/><i/><i/><i/><i/><i/></div>
          <div className='startup-status' key={startupStep}>
            <span className='startup-status-dot' />
            {[
              tr('Spouštím SAFARIO', 'Starting SAFARIO'),
              tr('Kontroluji zabezpečené přihlášení', 'Checking secure sign-in'),
              tr('Připravuji pracovní prostředí', 'Preparing your workspace'),
              tr('Dokončuji spuštění', 'Finishing startup')
            ][startupStep]}
          </div>
          <div className='startup-progress' aria-label={tr('Načítání aplikace', 'Loading application')}>
            <span />
          </div>
          <div className='startup-stages'>
            <span className={startupStep >= 1 ? 'complete' : 'active'}><i />{tr('Start', 'Start')}</span>
            <span className={startupStep >= 2 ? 'complete' : startupStep === 1 ? 'active' : ''}><i />{tr('Zabezpečení', 'Security')}</span>
            <span className={startupStep >= 3 ? 'complete' : startupStep === 2 ? 'active' : ''}><i />{tr('Prostředí', 'Workspace')}</span>
          </div>
          <div className='startup-bottom-note'>{tr('Přehled financí. Vždy pod kontrolou.', 'Your finances. Always in control.')}</div>
        </div>
      </div>
    </div>
  );
  if (!supabase) return <Dashboard user={{ id: 'local-only' }} onSignOut={() => {}} />;
  if (session?.user) return <Dashboard user={session.user} onSignOut={async () => { const { error } = await supabase.auth.signOut(); if (error) throw error; }} />;
  return <div style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'radial-gradient(circle at top,#20334a,#0b1421 65%)',padding:20,color:'#f4f0e8'}}><form onSubmit={submitAuth} style={{width:'min(100%,420px)',background:'#142236',border:'1px solid #34445a',borderRadius:18,padding:28,boxShadow:'0 20px 70px #0008'}}><div className="auth-header"><img className="auth-full-logo" src={import.meta.env.BASE_URL + 'safario-logo.svg'} alt='SAFARIO – Finance, investice a majetek'/><select aria-label="Language" defaultValue={localStorage.getItem('safario-language')||'cs'} onChange={e=>{localStorage.setItem('safario-language',e.target.value);window.location.reload();}} style={{background:'#0c1726',color:'#f4f0e8',border:'1px solid #43536a',borderRadius:8,padding:7}}><option value="cs">CZ</option><option value="en">EN</option></select></div><h2 style={{marginBottom:6}}>{authMode==='login'?tr('Přihlášení','Sign in'):tr('Vytvořit účet','Create account')}</h2><p style={{color:'#9aa9bd',fontSize:13}}>{authMode==='login' && displayName ? tr('Vítej zpět, ','Welcome back, ')+displayName+'. ' : ''}{tr('Stejným účtem se přihlas na telefonu i notebooku. Data se budou ukládat do cloudu.','Use the same account on your phone and computer. Your data will be stored in the cloud.')}</p>{authMode==='signup'&&<label style={{display:'block',marginTop:20,fontSize:12}}>{tr('Jméno','Name')}<input required type="text" autoComplete="name" value={displayName} onChange={e=>setDisplayName(e.target.value)} style={{display:'block',width:'100%',padding:12,marginTop:6,background:'#0c1726',border:'1px solid #43536a',borderRadius:8,color:'white'}} /></label>}<label style={{display:'block',marginTop:20,fontSize:12}}>{tr('E-mail','Email')}<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} style={{display:'block',width:'100%',padding:12,marginTop:6,background:'#0c1726',border:'1px solid #43536a',borderRadius:8,color:'white'}} /></label><label style={{display:'block',marginTop:14,fontSize:12}}>{tr('Heslo','Password')}<input required minLength={8} autoComplete={authMode==='signup'?'new-password':'current-password'} type="password" value={password} onChange={e=>setPassword(e.target.value)} style={{display:'block',width:'100%',padding:12,marginTop:6,background:'#0c1726',border:'1px solid #43536a',borderRadius:8,color:'white'}} /></label>{authMode==='signup'&&<label style={{display:'block',marginTop:14,fontSize:12}}>{tr('Zopakuj heslo','Confirm password')}<input required minLength={8} autoComplete="new-password" type="password" value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)} style={{display:'block',width:'100%',padding:12,marginTop:6,background:'#0c1726',border:'1px solid #43536a',borderRadius:8,color:'white'}} /></label>}{authError&&<p style={{color:'#f2a4a4',fontSize:12}}>{authError}</p>}{resetSent&&<p style={{color:'#70d0a5',fontSize:12}}>Odkaz pro obnovu hesla jsme odeslali na zadaný e-mail.</p>}<button disabled={busy} type="submit" style={{width:'100%',marginTop:20,padding:13,border:0,borderRadius:8,background:'#c5a15e',color:'#101827',fontWeight:800}}>{busy?tr('Pracuji…','Working…'):authMode==='login'?tr('Přihlásit se','Sign in'):tr('Vytvořit účet','Create account')}</button><button type="button" onClick={()=>{setAuthMode(authMode==='login'?'signup':'login');setAuthError('');}} style={{width:'100%',marginTop:12,padding:10,border:0,background:'transparent',color:'#e4c27e'}}>{authMode==='login'?tr('Ještě nemám účet – registrace','I need an account – sign up'):tr('Už mám účet – přihlásit','I already have an account – sign in')}</button>{authMode==='login'&&<button type="button" disabled={busy} onClick={resetPassword} style={{width:'100%',marginTop:8,padding:9,border:0,background:'transparent',color:'#9aa9bd',fontSize:12}}>{tr('Zapomněl jsem heslo','Forgot password')}</button>}</form></div>;
}

