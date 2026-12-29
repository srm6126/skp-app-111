import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { apiRequest } from '../../lib/adminStore';
import type { FaqRecord, SupportTicketRecord, TemplateRecord } from '../../types/admin';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  CloudinaryUploadField,
  Field,
  inputCls,
  Modal,
  Panel,
  SectionHeader,
  StatusText,
  ToggleRow,
} from '../AdminUI';

export const ContentDetectionSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, toast } = useAdmin();
  const c = settings.contentDetection;
  const [sample, setSample] = useState('Call me on 01711223344 or visit https://spam-link.example now!');
  const [scanResult, setScanResult] = useState<{
    flagged: boolean;
    flags: string[];
    sanitizedText: string;
    warnings: number;
    maxWarnings: number;
    shouldAutoBan: boolean;
  } | null>(null);

  const runLiveTest = async () => {
    try {
      const res = await apiRequest<NonNullable<typeof scanResult>>('/api/content/scan', {
        method: 'POST',
        body: JSON.stringify({
          text: sample,
          previousWarnings: 2,
          rules: {
            ...c,
            blockedLanguages: settings.languageFilter.blockedLanguages,
          },
        }),
      });
      setScanResult(res);
      toast(res.flagged ? `Detected ${res.flags.length} violation(s).` : 'Content passed safety scan.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Scan failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={19}
        title="Content Detection"
        description="Automated moderation for outside links, phone numbers, emails, banned words, adult content, spam, and 3-warning auto-ban."
        actions={<button type="button" onClick={() => saveSectionNow('contentDetection')} className={btnPrimary}>Save Detection Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Detection Switches">
          <ToggleRow label="Enable AI Detection" checked={c.enableAiDetection} onChange={(v) => updateSetting('contentDetection', { enableAiDetection: v })} />
          <ToggleRow label="Detect Outside Links" checked={c.detectOutsideLinks} onChange={(v) => updateSetting('contentDetection', { detectOutsideLinks: v })} />
          <ToggleRow label="Detect Phone Numbers" checked={c.detectPhoneNumbers} onChange={(v) => updateSetting('contentDetection', { detectPhoneNumbers: v })} />
          <ToggleRow label="Detect Email Addresses" checked={c.detectEmail} onChange={(v) => updateSetting('contentDetection', { detectEmail: v })} />
          <ToggleRow label="Detect Banned Words" checked={c.detectBannedWords} onChange={(v) => updateSetting('contentDetection', { detectBannedWords: v })} />
          <ToggleRow label="Detect Adult Content" checked={c.detectAdultContent} onChange={(v) => updateSetting('contentDetection', { detectAdultContent: v })} />
          <ToggleRow label="Detect Spam" checked={c.detectSpam} onChange={(v) => updateSetting('contentDetection', { detectSpam: v })} />
          <ToggleRow label="Auto-Block Flagged Content" checked={c.autoBlock} onChange={(v) => updateSetting('contentDetection', { autoBlock: v })} />
          <ToggleRow label="Replace Matches with ***" checked={c.replaceWithStars} onChange={(v) => updateSetting('contentDetection', { replaceWithStars: v })} />
          <ToggleRow label="Auto-Ban on 3rd Warning" checked={c.autoBanOnThird} onChange={(v) => updateSetting('contentDetection', { autoBanOnThird: v })} />
        </Panel>

        <Panel title="Thresholds, Blocklist & Warning Template">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Detection Sensitivity">
                <select value={c.sensitivity} onChange={(e) => updateSetting('contentDetection', { sensitivity: e.target.value as 'Low' | 'Medium' | 'High' })} className={inputCls}>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </Field>
              <Field label="Max Warnings (default 3)">
                <input type="number" min={1} max={10} value={c.maxWarnings} onChange={(e) => updateSetting('contentDetection', { maxWarnings: Number(e.target.value) || 3 })} className={`${inputCls} tabular-nums`} />
              </Field>
            </div>
            <Field label="Blocked Words">
              <textarea rows={4} value={c.blockedWords} onChange={(e) => updateSetting('contentDetection', { blockedWords: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Warning Template">
              <textarea rows={3} value={c.warningTemplate} onChange={(e) => updateSetting('contentDetection', { warningTemplate: e.target.value })} className={inputCls} />
            </Field>
          </div>
        </Panel>
      </div>

      <Panel title="Live Filter Tester" subtitle="Test your active rules (simulates user with 2 existing warnings to verify 3-warning auto-ban)">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input type="text" value={sample} onChange={(e) => setSample(e.target.value)} className={inputCls} />
          <button type="button" onClick={runLiveTest} className={btnPrimary}>Run Scan</button>
        </div>
        {scanResult && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <StatusText status={scanResult.flagged ? 'Error' : 'Active'} />
              <span className="text-slate-500">Flags: {scanResult.flags.length ? scanResult.flags.join(', ') : 'None'}</span>
              <span className="text-slate-500">Warnings: {scanResult.warnings}/{scanResult.maxWarnings}</span>
              {scanResult.shouldAutoBan && <span className="font-semibold text-rose-600">AUTO-BAN TRIGGERED</span>}
            </div>
            <div className="mt-2 font-mono text-xs text-slate-800 dark:text-slate-200">{scanResult.sanitizedText}</div>
          </div>
        )}
      </Panel>
    </div>
  );
};

export const LanguageMediaFilterSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const lf = settings.languageFilter;
  const langs = ['English', 'বাংলা', 'हिन्दी', 'العربية'];

  const toggleArr = (field: 'blockedLanguages' | 'allowedLanguages', lang: string) => {
    const curr = lf[field];
    const next = curr.includes(lang) ? curr.filter((x) => x !== lang) : [...curr, lang];
    updateSetting('languageFilter', { [field]: next });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={20}
        title="Language & Media Filter"
        description="Block or allow scripts across audio, video, live chat, comments, bios, and usernames with automatic 3-warning bans."
        actions={<button type="button" onClick={() => saveSectionNow('languageFilter')} className={btnPrimary}>Save Language Filters</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Language Policies">
          <div className="space-y-4">
            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Blocked Languages</span>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                {langs.map((l) => (
                  <label key={`b-${l}`} className="flex items-center gap-2">
                    <input type="checkbox" checked={lf.blockedLanguages.includes(l)} onChange={() => toggleArr('blockedLanguages', l)} className="h-4 w-4 rounded border-slate-300 text-rose-600" />
                    {l}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Allowed Languages</span>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                {langs.map((l) => (
                  <label key={`a-${l}`} className="flex items-center gap-2">
                    <input type="checkbox" checked={lf.allowedLanguages.includes(l)} onChange={() => toggleArr('allowedLanguages', l)} className="h-4 w-4 rounded border-slate-300 text-violet-600" />
                    {l}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-2">
              <Field label="Warning Reset (days)">
                <input type="number" value={lf.warningCountResetDays} onChange={(e) => updateSetting('languageFilter', { warningCountResetDays: Number(e.target.value) || 30 })} className={`${inputCls} tabular-nums`} />
              </Field>
              <Field label="Max Warnings">
                <input type="number" value={lf.maxWarningsBeforeBan} onChange={(e) => updateSetting('languageFilter', { maxWarningsBeforeBan: Number(e.target.value) || 3 })} className={`${inputCls} tabular-nums`} />
              </Field>
              <Field label="Ban Days (0=perm)">
                <input type="number" min={0} value={lf.banDurationDays} onChange={(e) => updateSetting('languageFilter', { banDurationDays: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
              </Field>
            </div>
          </div>
        </Panel>
        <Panel title="Media & Surface Filters">
          <ToggleRow label="Detect Foreign Language" checked={lf.detectForeignLanguage} onChange={(v) => updateSetting('languageFilter', { detectForeignLanguage: v })} />
          <ToggleRow label="Audio Message Filter" checked={lf.audioMessageFilter} onChange={(v) => updateSetting('languageFilter', { audioMessageFilter: v })} />
          <ToggleRow label="Video Message Filter" checked={lf.videoMessageFilter} onChange={(v) => updateSetting('languageFilter', { videoMessageFilter: v })} />
          <ToggleRow label="Live Chat Filter" checked={lf.liveChatFilter} onChange={(v) => updateSetting('languageFilter', { liveChatFilter: v })} />
          <ToggleRow label="Comment Filter" checked={lf.commentFilter} onChange={(v) => updateSetting('languageFilter', { commentFilter: v })} />
          <ToggleRow label="Bio Filter" checked={lf.bioFilter} onChange={(v) => updateSetting('languageFilter', { bioFilter: v })} />
          <ToggleRow label="Username Filter" checked={lf.usernameFilter} onChange={(v) => updateSetting('languageFilter', { usernameFilter: v })} />
          <ToggleRow label="Auto-Replace with ***" checked={lf.autoReplaceStars} onChange={(v) => updateSetting('languageFilter', { autoReplaceStars: v })} />
          <ToggleRow label="Auto-Ban on 3rd Warning" checked={lf.autoBanOnThird} onChange={(v) => updateSetting('languageFilter', { autoBanOnThird: v })} />
        </Panel>
      </div>
    </div>
  );
};

export const SupportReportsSection: React.FC = () => {
  const { tickets, setTickets, reports, setReports, setUsers, settings, updateSetting, saveSectionNow, logAudit, toast } = useAdmin();
  const sc = settings.supportConfig;
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [newCat, setNewCat] = useState('');

  const sendReply = (t: SupportTicketRecord) => {
    const reply = (replyDrafts[t.id] || '').trim();
    if (!reply) return;
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, reply, status: 'Replied', updatedAt: new Date().toISOString() } : x)));
    setReplyDrafts((prev) => ({ ...prev, [t.id]: '' }));
    logAudit('REPLY_TICKET', `supportTickets/${t.id}`, '', reply);
    toast('Reply sent.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={21}
        title="Support & Reports"
        description="Respond to user tickets, manage live support hours and auto-reply, and act on abuse reports."
        actions={<button type="button" onClick={() => saveSectionNow('supportConfig')} className={btnPrimary}>Save Support Settings</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Live Chat Support & Working Hours">
          <ToggleRow label="Live Chat Support" checked={sc.liveChatSupport} onChange={(v) => updateSetting('supportConfig', { liveChatSupport: v })} />
          <ToggleRow label="Auto-Reply Offline" checked={sc.autoReplyOffline} onChange={(v) => updateSetting('supportConfig', { autoReplyOffline: v })} />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Start Time"><input type="time" value={sc.workingHoursStart} onChange={(e) => updateSetting('supportConfig', { workingHoursStart: e.target.value })} className={inputCls} /></Field>
            <Field label="End Time"><input type="time" value={sc.workingHoursEnd} onChange={(e) => updateSetting('supportConfig', { workingHoursEnd: e.target.value })} className={inputCls} /></Field>
          </div>
          <div className="mt-3">
            <Field label="Offline Auto-Reply Message">
              <textarea rows={2} value={sc.offlineReplyMessage} onChange={(e) => updateSetting('supportConfig', { offlineReplyMessage: e.target.value })} className={inputCls} />
            </Field>
          </div>
        </Panel>

        <Panel title="Report Categories">
          <div className="flex flex-wrap gap-2">
            {sc.reportCategories.map((cat) => (
              <div key={cat} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700">
                <span>{cat}</span>
                <button type="button" onClick={() => updateSetting('supportConfig', { reportCategories: sc.reportCategories.filter((x) => x !== cat) })} className="text-rose-500">×</button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input type="text" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Add category…" className={inputCls} />
            <button type="button" onClick={() => { if (!newCat.trim()) return; updateSetting('supportConfig', { reportCategories: [...sc.reportCategories, newCat.trim()] }); setNewCat(''); }} className={btnSecondary}>Add</button>
          </div>
        </Panel>
      </div>

      <Panel title="Support Tickets">
        <div className="space-y-4">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-slate-900 dark:text-slate-100">{t.subject}</span>
                  <span className="ml-2 text-xs text-slate-500">{t.userName} · {t.priority} Priority</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusText status={t.status} />
                  {t.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => {
                        setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: 'Resolved' } : x)));
                        toast('Ticket marked resolved.');
                      }}
                      className={btnSecondary}
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t.lastMessage}</p>
              {t.reply && <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">Admin Reply: {t.reply}</p>}
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={replyDrafts[t.id] || ''}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [t.id]: e.target.value })}
                  placeholder="Write reply…"
                  className={inputCls}
                />
                <button type="button" onClick={() => sendReply(t)} className={btnPrimary}>Send Reply</button>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="User Reports">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
              <th className="py-2 pr-4 font-medium">Reported User</th>
              <th className="py-2 pr-4 font-medium">Category · Reason</th>
              <th className="py-2 pr-4 font-medium">Status</th>
              <th className="py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {reports.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 pr-4 font-medium">{r.targetName}</td>
                <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">{r.category} — {r.reason}</td>
                <td className="py-2.5 pr-4"><StatusText status={r.status} /></td>
                <td className="py-2.5 text-right">
                  {r.status === 'Pending' && (
                    <div className="inline-flex gap-1.5">
                      <button type="button" onClick={() => { setReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'Dismissed' } : x))); toast('Report dismissed.'); }} className={btnSecondary}>Dismiss</button>
                      <button
                        type="button"
                        onClick={() => {
                          setReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'Actioned' } : x)));
                          setUsers((prev) => prev.map((u) => (u.id === r.targetUserId ? { ...u, status: 'Banned' } : u)));
                          logAudit('BAN_FROM_REPORT', `users/${r.targetUserId}`);
                          toast(`Banned ${r.targetName}.`);
                        }}
                        className={btnDanger}
                      >
                        Ban User
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
};

export const FaqTemplatesSection: React.FC = () => {
  const { faqs, setFaqs, templates, setTemplates, settings, updateSetting, toast } = useAdmin();
  const faqCategories = settings.supportConfig.faqCategories;
  const [newFaqCat, setNewFaqCat] = useState('');
  const [faqForm, setFaqForm] = useState({ category: faqCategories[0] || 'Account', question: '', answer: '' });
  const [editingFaq, setEditingFaq] = useState<FaqRecord | null>(null);
  const [selectedTplId, setSelectedTplId] = useState(templates[0]?.id || '');
  const selectedTpl = templates.find((t) => t.id === selectedTplId) || templates[0];

  const renderPreview = (text: string) =>
    text
      .replace(/\{\{name\}\}/g, 'Nusrat Jahan')
      .replace(/\{\{amount\}\}/g, '৳1,500')
      .replace(/\{\{coins\}\}/g, '1,000')
      .replace(/\{\{date\}\}/g, new Date().toISOString().slice(0, 10));

  const addFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqForm.question.trim()) return;
    const now = new Date().toISOString();
    const item: FaqRecord = { id: `faq-${Date.now()}`, ...faqForm, active: true, createdAt: now, updatedAt: now };
    setFaqs((prev) => [item, ...prev]);
    setFaqForm({ category: 'Account', question: '', answer: '' });
    toast('FAQ added.');
  };

  const insertVar = (chip: string) => {
    if (!selectedTpl) return;
    setTemplates((prev) =>
      prev.map((t) => (t.id === selectedTpl.id ? { ...t, body: `${t.body} ${chip}`, updatedAt: new Date().toISOString() } : t)),
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={22}
        title="FAQ & Templates"
        description="Manage help center FAQs and Email (6), SMS (3), and Push (3) templates with live variable replacement."
      />
      <Panel title="FAQ Categories" subtitle="Organize help center articles into custom categories">
        <div className="flex flex-wrap gap-2">
          {faqCategories.map((cat) => (
            <div key={cat} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700">
              <span>{cat}</span>
              <button
                type="button"
                onClick={() => updateSetting('supportConfig', { faqCategories: faqCategories.filter((x) => x !== cat) })}
                className="text-rose-500 hover:text-rose-700"
                aria-label={`Remove ${cat}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex max-w-md gap-2">
          <input type="text" value={newFaqCat} onChange={(e) => setNewFaqCat(e.target.value)} placeholder="New FAQ category…" className={inputCls} />
          <button
            type="button"
            onClick={() => {
              if (!newFaqCat.trim() || faqCategories.includes(newFaqCat.trim())) return;
              updateSetting('supportConfig', { faqCategories: [...faqCategories, newFaqCat.trim()] });
              setNewFaqCat('');
              toast('FAQ category added.');
            }}
            className={btnSecondary}
          >
            Add
          </button>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Add FAQ">
          <form onSubmit={addFaq} className="space-y-3">
            <Field label="Category">
              <select value={faqForm.category} onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })} className={inputCls}>
                {faqCategories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </Field>
            <Field label="Question"><input type="text" required value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} className={inputCls} /></Field>
            <Field label="Answer"><textarea rows={3} required value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} className={inputCls} /></Field>
            <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Add FAQ</button>
          </form>
        </Panel>
        <Panel title="Active FAQs">
          <div className="space-y-3">
            {faqs.map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium">{f.question}</div>
                    <div className="mt-1 text-xs text-slate-500">{f.category} · {f.answer}</div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button type="button" onClick={() => setEditingFaq(f)} className={btnSecondary}>Edit</button>
                    <button type="button" onClick={() => setFaqs((prev) => prev.map((x) => (x.id === f.id ? { ...x, active: !x.active } : x)))} className={btnSecondary}>
                      {f.active ? 'On' : 'Off'}
                    </button>
                    <button type="button" onClick={() => setFaqs((prev) => prev.filter((x) => x.id !== f.id))} className={btnDanger}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Modal open={Boolean(editingFaq)} onClose={() => setEditingFaq(null)} title="Edit FAQ">
        {editingFaq && (
          <div className="space-y-3">
            <Field label="Category">
              <select value={editingFaq.category} onChange={(e) => setEditingFaq({ ...editingFaq, category: e.target.value })} className={inputCls}>
                {faqCategories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </Field>
            <Field label="Question"><input type="text" value={editingFaq.question} onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })} className={inputCls} /></Field>
            <Field label="Answer"><textarea rows={3} value={editingFaq.answer} onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })} className={inputCls} /></Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingFaq(null)} className={btnSecondary}>Cancel</button>
              <button
                type="button"
                onClick={() => {
                  setFaqs((prev) => prev.map((x) => (x.id === editingFaq.id ? { ...editingFaq, updatedAt: new Date().toISOString() } : x)));
                  toast('FAQ updated.');
                  setEditingFaq(null);
                }}
                className={btnPrimary}
              >
                Save FAQ
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Panel title="Message Templates (Email / SMS / Push)" subtitle="Click variable chips to insert dynamic placeholders and preview output">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-1 lg:col-span-4">
            {templates.map((t: TemplateRecord) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTplId(t.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm cursor-pointer ${
                  selectedTpl?.id === t.id
                    ? 'bg-violet-50 font-medium text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                <span>{t.name}</span>
                <span className="text-xs text-slate-400">{t.channel}</span>
              </button>
            ))}
          </div>
          {selectedTpl && (
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap gap-2">
                {['{{name}}', '{{amount}}', '{{coins}}', '{{date}}'].map((chip) => (
                  <button key={chip} type="button" onClick={() => insertVar(chip)} className={`${btnSecondary} font-mono text-xs`}>
                    {chip}
                  </button>
                ))}
              </div>
              {selectedTpl.channel !== 'SMS' && (
                <Field label="Subject">
                  <input
                    type="text"
                    value={selectedTpl.subject}
                    onChange={(e) => setTemplates((prev) => prev.map((t) => (t.id === selectedTpl.id ? { ...t, subject: e.target.value } : t)))}
                    className={inputCls}
                  />
                </Field>
              )}
              <Field label="Template Body">
                <textarea
                  rows={4}
                  value={selectedTpl.body}
                  onChange={(e) => setTemplates((prev) => prev.map((t) => (t.id === selectedTpl.id ? { ...t, body: e.target.value } : t)))}
                  className={inputCls}
                />
              </Field>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                <div className="font-semibold text-slate-700 dark:text-slate-300">Rendered Preview</div>
                {selectedTpl.subject && <div className="mt-1 font-medium">{renderPreview(selectedTpl.subject)}</div>}
                <div className="mt-1 text-slate-600 dark:text-slate-400">{renderPreview(selectedTpl.body)}</div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => toast(`Saved ${selectedTpl.channel} template: ${selectedTpl.name}`)} className={btnPrimary}>Save Template</button>
                <button type="button" onClick={() => toast(`Preview test simulated for ${selectedTpl.name}. Configure SMTP/FCM in Section 35 for live delivery.`, 'info')} className={btnSecondary}>Send Test</button>
              </div>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
};

export const NotificationsBannerSection: React.FC = () => {
  const { notifications, setNotifications, popups, setPopups, settings, updateSetting, saveSectionNow, adminToken, toast, logAudit } = useAdmin();
  const nc = settings.notificationConfig;
  const [form, setForm] = useState({ audience: 'All' as const, title: '', body: '', link: '/', imageUrl: '', schedule: 'Now', scheduledAt: '', sound: true, badge: true });
  const [popupTitle, setPopupTitle] = useState('');
  const [popupBody, setPopupBody] = useState('');
  const [popupImage, setPopupImage] = useState('');

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        audience: form.audience,
        title: form.title.trim(),
        body: form.body.trim(),
        link: form.link,
        imageUrl: form.imageUrl,
        scheduledAt: form.schedule === 'Later' && form.scheduledAt ? form.scheduledAt : now,
        sound: form.sound,
        badge: form.badge,
        status: form.schedule === 'Later' ? 'Scheduled' : 'Sent',
        createdAt: now,
      },
      ...prev,
    ]);
    logAudit('SEND_NOTIFICATION', `audience:${form.audience}`, '', form.title.trim());
    toast(form.schedule === 'Later' ? 'Notification scheduled.' : 'Notification sent.');
    setForm({ ...form, title: '', body: '' });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={23}
        title="Notification & Banner"
        description="Dispatch targeted notifications, manage promotional popups, and configure legal URLs."
        actions={<button type="button" onClick={() => saveSectionNow('notificationConfig')} className={btnPrimary}>Save Legal & Popup Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Send Notification">
          <form onSubmit={send} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Audience">
                <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as typeof form.audience })} className={inputCls}>
                  {['All', 'Male', 'Female', 'Golden', 'Selected'].map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </Field>
              <Field label="Schedule">
                <select value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} className={inputCls}>
                  <option value="Now">Send Now</option>
                  <option value="Later">Schedule Later</option>
                </select>
              </Field>
            </div>
            {form.schedule === 'Later' && (
              <Field label="Schedule Date/Time"><input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} className={inputCls} /></Field>
            )}
            <Field label="Title"><input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} /></Field>
            <Field label="Body"><textarea rows={2} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className={inputCls} /></Field>
            <Field label="Target Link"><input type="text" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} className={inputCls} /></Field>
            <CloudinaryUploadField
              label="Notification Image (Optional)"
              value={form.imageUrl}
              onChange={(imageUrl) => setForm({ ...form, imageUrl })}
              adminToken={adminToken}
              onError={(m) => toast(m, 'error')}
              onSuccess={(m) => toast(m, 'success')}
            />
            <div className="flex gap-6 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.sound} onChange={(e) => setForm({ ...form, sound: e.target.checked })} className="text-violet-600" /> Sound</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.checked })} className="text-violet-600" /> Badge</label>
            </div>
            <button type="submit" className={btnPrimary}>Dispatch Notification</button>
          </form>
        </Panel>

        <Panel title="Popup Management & Legal URLs">
          <div className="space-y-3">
            <Field label="Popup Frequency">
              <select value={nc.popupFrequency} onChange={(e) => updateSetting('notificationConfig', { popupFrequency: e.target.value as typeof nc.popupFrequency })} className={inputCls}>
                <option value="once">Once</option>
                <option value="daily">Daily</option>
                <option value="session">Per Session</option>
              </select>
            </Field>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Field label="Privacy URL"><input type="text" value={nc.legalPrivacyUrl} onChange={(e) => updateSetting('notificationConfig', { legalPrivacyUrl: e.target.value })} className={inputCls} /></Field>
              <Field label="Terms URL"><input type="text" value={nc.legalTermsUrl} onChange={(e) => updateSetting('notificationConfig', { legalTermsUrl: e.target.value })} className={inputCls} /></Field>
              <Field label="Refund URL"><input type="text" value={nc.legalRefundUrl} onChange={(e) => updateSetting('notificationConfig', { legalRefundUrl: e.target.value })} className={inputCls} /></Field>
              <Field label="Support URL"><input type="text" value={nc.legalSupportUrl} onChange={(e) => updateSetting('notificationConfig', { legalSupportUrl: e.target.value })} className={inputCls} /></Field>
            </div>
            <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
              <span className="text-xs font-medium">Add Popup</span>
              <div className="mt-2 space-y-2">
                <input type="text" value={popupTitle} onChange={(e) => setPopupTitle(e.target.value)} placeholder="Popup title" className={inputCls} />
                <input type="text" value={popupBody} onChange={(e) => setPopupBody(e.target.value)} placeholder="Popup body" className={inputCls} />
                <input type="text" value={popupImage} onChange={(e) => setPopupImage(e.target.value)} placeholder="Image URL (Cloudinary)" className={inputCls} />
                <button
                  type="button"
                  onClick={() => {
                    if (!popupTitle.trim()) return;
                    setPopups((prev) => [{ id: `pop-${Date.now()}`, title: popupTitle.trim(), body: popupBody.trim(), imageUrl: popupImage.trim(), link: '/', frequency: nc.popupFrequency, active: true, createdAt: new Date().toISOString() }, ...prev]);
                    setPopupTitle('');
                    setPopupBody('');
                    setPopupImage('');
                    toast('Popup added.');
                  }}
                  className={btnSecondary}
                >
                  Add Popup
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {popups.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 text-xs border-b border-slate-100 py-1.5 dark:border-slate-800">
                    <span className="truncate">{p.title} ({p.frequency}) · {p.active ? 'Active' : 'Paused'}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={() => setPopups((prev) => prev.map((x) => (x.id === p.id ? { ...x, active: !x.active } : x)))} className="text-violet-600 hover:underline">
                        {p.active ? 'Pause' : 'Enable'}
                      </button>
                      <button type="button" onClick={() => setPopups((prev) => prev.filter((x) => x.id !== p.id))} className="text-rose-600 hover:underline">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Notification History">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
              <th className="py-2 pr-4 font-medium">Title</th>
              <th className="py-2 pr-4 font-medium">Audience</th>
              <th className="py-2 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {notifications.map((n) => (
              <tr key={n.id}>
                <td className="py-2.5 pr-4"><span className="font-medium">{n.title}</span> — <span className="text-xs text-slate-500">{n.body}</span></td>
                <td className="py-2.5 pr-4 text-xs">{n.audience}</td>
                <td className="py-2.5 text-right"><StatusText status={n.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
};

export const LanguageCurrencySection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const lc = settings.languageCurrency;
  const langs = ['English', 'বাংলা', 'Hindi', 'Arabic'];

  return (
    <div className="space-y-6">
      <SectionHeader
        number={27}
        title="Language & Currency"
        description="Configure default locale, available languages, and BDT/USD/EUR conversion rates."
        actions={<button type="button" onClick={() => saveSectionNow('languageCurrency')} className={btnPrimary}>Save Locale Settings</button>}
      />
      <Panel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Default Language">
            <select value={lc.defaultLanguage} onChange={(e) => updateSetting('languageCurrency', { defaultLanguage: e.target.value as typeof lc.defaultLanguage })} className={inputCls}>
              {langs.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Currency Symbol">
            <input type="text" value={lc.currencySymbol} onChange={(e) => updateSetting('languageCurrency', { currencySymbol: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Currency Code">
            <input type="text" value={lc.currencyCode} onChange={(e) => updateSetting('languageCurrency', { currencyCode: e.target.value })} className={`${inputCls} font-mono uppercase`} />
          </Field>
          <Field label="USD Rate (per 1 USD)">
            <input type="number" value={lc.usdRate} onChange={(e) => updateSetting('languageCurrency', { usdRate: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
          </Field>
          <Field label="EUR Rate (per 1 EUR)">
            <input type="number" value={lc.eurRate} onChange={(e) => updateSetting('languageCurrency', { eurRate: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
          </Field>
        </div>
        <div className="mt-4">
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Available Languages</span>
          <div className="mt-2 flex flex-wrap gap-4 text-sm">
            {langs.map((l) => (
              <label key={l} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={lc.availableLanguages.includes(l)}
                  onChange={() => {
                    const next = lc.availableLanguages.includes(l) ? lc.availableLanguages.filter((x) => x !== l) : [...lc.availableLanguages, l];
                    updateSetting('languageCurrency', { availableLanguages: next });
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-violet-600"
                />
                {l}
              </label>
            ))}
          </div>
        </div>
        <div className="mt-3">
          <ToggleRow label="Auto Currency Detect" checked={lc.autoCurrencyDetect} onChange={(v) => updateSetting('languageCurrency', { autoCurrencyDetect: v })} />
        </div>
      </Panel>
    </div>
  );
};
