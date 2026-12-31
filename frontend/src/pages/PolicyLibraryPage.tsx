import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Search,
  Upload,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useOpsGuard } from '../context/OpsGuardContext';
import { DemoBadge, VerificationBadge } from '../components/Badges';
import { PolicyDocument } from '../types/opsguard';

export function PolicyLibraryPage() {
  const { policies, globalSearch, addDemoPolicy, refreshAll } = useOpsGuard();
  const [selectedId, setSelectedId] = useState<string>(policies[0]?.id ?? 'DEMO-DOC-01');
  const [activeTab, setActiveTab] = useState<string>('All');
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [pageIndex, setPageIndex] = useState<number>(1);
  const [showUploadModal, setShowUploadModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Incident Ops');
  const [newType, setNewType] = useState<PolicyDocument['docType']>('SOP');
  const [newPassage, setNewPassage] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const categories = Array.from(new Set(policies.map((p) => p.category)));
  const types = Array.from(new Set(policies.map((p) => p.docType)));

  const filteredPolicies = useMemo(() => {
    const q = (searchText || globalSearch).trim().toLowerCase();
    return policies.filter((p) => {
      const matchTab = activeTab === 'All' || p.verification === activeTab;
      const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchType = typeFilter === 'All' || p.docType === typeFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchTab && matchCat && matchType && matchQ;
    });
  }, [policies, activeTab, categoryFilter, typeFilter, searchText, globalSearch]);

  const selectedDoc =
    policies.find((p) => p.id === selectedId) ?? filteredPolicies[0] ?? policies[0];

  const handleSelectDoc = (doc: PolicyDocument) => {
    setSelectedId(doc.id);
    const defaultIdx = doc.pages.findIndex((pg) => pg.pageNumber === doc.defaultPage);
    setPageIndex(defaultIdx >= 0 ? defaultIdx : 0);
  };

  const activePage = selectedDoc?.pages[pageIndex] ?? selectedDoc?.pages[0];

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    try {
      if (uploadFile) {
        await apiClient.ingestPolicyFile(uploadFile, newCategory, newType);
        await refreshAll();
        setUploadFile(null);
      } else {
        if (!newName.trim() || !newPassage.trim()) return;
        await addDemoPolicy(newName.trim(), newCategory, newType, newPassage.trim());
        setNewName('');
        setNewPassage('');
      }
      setShowUploadModal(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Policy upload failed.');
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-dark-on-surface">
              Policy Library
            </h1>
            <DemoBadge label="SYNTHETIC DEMO CORPUS" />
          </div>
          <p className="text-sm text-dark-on-surface-variant mt-1">
            Centralised demonstration policy management, verification tracking, and passage retrieval.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUploadModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium hover:bg-electric-violet/90 transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          Upload Demo Policy
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Total Documents</span>
            <DemoBadge label="Demo" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">{12 + policies.length}</span>
            <span className="text-xs font-medium text-dark-secondary">Synthetic</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Demonstration corpus only</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Published</span>
            <CheckCircle2 className="w-4 h-4 text-success" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">11</span>
            <span className="text-xs text-dark-on-surface-variant">AI Indexed</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Active for retrieval</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Draft Documents</span>
            <FileText className="w-4 h-4 text-dark-on-surface-variant" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">4</span>
            <span className="text-xs text-dark-on-surface-variant">Not indexed</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Excluded from AI lookup</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Pending Review</span>
            <Clock className="w-4 h-4 text-warning" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">3</span>
            <span className="px-2 py-0.5 rounded-xs bg-warning-container/80 border border-warning/40 text-[11px] font-medium text-on-warning-container">
              Needs Sign-off
            </span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Awaiting policy approval</p>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'All', label: `All Documents (${policies.length} Demo)` },
            { key: 'Verified', label: 'Verified' },
            { key: 'Unverified', label: 'Unverified' },
            { key: 'Outdated', label: 'Outdated' },
            { key: 'Awaiting Approval', label: 'Awaiting Approval' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-electric-violet text-on-electric-violet'
                  : 'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-dark-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search document title, passage, or owner..."
              className="w-full bg-dark-surface-container-low border border-dark-outline-variant rounded-sm pl-8 pr-3 py-2 text-xs text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-electric-violet"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-dark-surface-container-low border border-dark-outline-variant rounded-sm px-3 py-2 text-xs text-dark-on-surface"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-dark-surface-container-low border border-dark-outline-variant rounded-sm px-3 py-2 text-xs text-dark-on-surface"
          >
            <option value="All">All Types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split: Document Registry + Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <section className="xl:col-span-8 rounded-md bg-dark-surface-container-low border border-dark-outline-variant overflow-hidden">
          <div className="px-4 py-3 border-b border-dark-outline-variant flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-dark-on-surface">Document Registry</h2>
              <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 text-dark-on-secondary-container text-[11px] font-medium">
                Synthetic Demo Policies
              </span>
            </div>
            <span className="text-xs text-dark-on-surface-variant">
              Select a document to preview
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-outline-variant bg-dark-surface-container/60 text-[11px] font-medium text-dark-on-surface-variant">
                  <th className="py-2.5 px-3">Document Name</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Version</th>
                  <th className="py-2.5 px-3">Updated</th>
                  <th className="py-2.5 px-3">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-outline-variant/60 text-xs">
                {filteredPolicies.map((doc) => {
                  const isSelected = selectedDoc?.id === doc.id;
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => handleSelectDoc(doc)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-dark-surface-container-high/70 border-l-2 border-l-electric-violet'
                          : 'hover:bg-dark-surface-container/50'
                      }`}
                    >
                      <td className="py-3 px-3">
                        <div className="font-medium text-dark-on-surface">{doc.name}</div>
                        <div className="font-mono text-[11px] text-dark-on-surface-variant mt-0.5">
                          {doc.id} • {doc.docType}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-dark-on-surface-variant">{doc.category}</td>
                      <td className="py-3 px-3 font-mono text-dark-secondary">{doc.version}</td>
                      <td className="py-3 px-3 font-mono text-dark-on-surface-variant">
                        {doc.updated}
                      </td>
                      <td className="py-3 px-3">
                        <VerificationBadge status={doc.verification} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Document Preview */}
        {selectedDoc && activePage && (
          <aside className="xl:col-span-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-dark-secondary shrink-0" />
                <h2 className="text-sm font-semibold text-dark-on-surface truncate">
                  {selectedDoc.name}
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-xs bg-dark-primary-container/60 border border-electric-violet/40 font-mono text-[11px] text-dark-on-primary-container shrink-0">
                {selectedDoc.id}
              </span>
            </div>

            <div className="px-3 py-2 rounded-sm bg-dark-secondary-container/40 border border-dark-secondary/30 flex items-center justify-between text-xs">
              <span className="text-dark-secondary">
                Synthetic demo policy — not an official DAKH document
              </span>
              <span className="font-mono text-dark-on-surface">{selectedDoc.version}</span>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-2 py-1.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs">
              <button
                type="button"
                disabled={pageIndex <= 0}
                onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-dark-surface-container-high disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <span className="font-mono text-dark-on-surface-variant">
                Page {activePage.pageNumber} of {selectedDoc.totalPages}
              </span>
              <button
                type="button"
                disabled={pageIndex >= selectedDoc.pages.length - 1}
                onClick={() =>
                  setPageIndex((i) => Math.min(selectedDoc.pages.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-dark-surface-container-high disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Extracted Text Preview */}
            <div className="p-3.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-dark-on-surface-variant">
                  Extracted Text Preview
                </span>
                <span className="font-mono text-dark-secondary">Sec [{activePage.section}]</span>
              </div>

              <p className="text-dark-on-surface-variant leading-relaxed">
                {activePage.beforeText}
              </p>

              <div className="p-3 rounded-sm bg-electric-violet/15 border border-electric-violet/50">
                <div className="text-[11px] font-medium text-dark-primary mb-1">
                  Highlighted Matching Passage
                </div>
                <p className="text-dark-on-surface leading-relaxed">
                  &ldquo;{activePage.highlightedPassage}&rdquo;
                </p>
              </div>

              <p className="text-dark-on-surface-variant leading-relaxed">
                {activePage.afterText}
              </p>
            </div>

            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-dark-outline-variant/60">
              <span className="font-mono text-dark-on-surface-variant">
                Trace: {selectedDoc.id} • p. {activePage.pageNumber} • Sec {activePage.section}
              </span>
              <span className="font-mono text-dark-secondary">DEMO DATA</span>
            </div>
          </aside>
        )}
      </div>

      {/* Upload Demo Policy Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleUploadSubmit}
            className="w-full max-w-md rounded-md bg-dark-surface-container border border-dark-outline-variant p-5 flex flex-col gap-3.5"
          >
            <h3 className="text-base font-semibold text-dark-on-surface">
              Ingest Policy Document (.pdf / .txt)
            </h3>
            <p className="text-xs text-dark-on-surface-variant">
              Uploaded policies are stored as Awaiting Approval and excluded from authoritative RAG answers until verified.
            </p>
            {uploadError && (
              <div className="px-3 py-2 rounded-xs bg-critical-container/60 border border-critical/50 text-xs text-on-critical-container">
                {uploadError}
              </div>
            )}
            <label className="block text-[11px] text-dark-on-surface-variant">
              Upload PDF or TXT (max 5 MB)
              <input
                type="file"
                accept=".pdf,.txt"
                onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-xs text-dark-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded-xs file:border-0 file:bg-dark-surface-container-high file:text-dark-on-surface"
              />
            </label>
            {!uploadFile && (
              <>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Or enter demo filename (e.g. Demo_Exam_Policy.pdf)"
                  className="bg-dark-surface-container-low border border-dark-outline-variant rounded-sm px-3 py-2 text-xs text-dark-on-surface"
                />
              </>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Category"
                className="bg-dark-surface-container-low border border-dark-outline-variant rounded-sm px-3 py-2 text-xs text-dark-on-surface"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as PolicyDocument['docType'])}
                className="bg-dark-surface-container-low border border-dark-outline-variant rounded-sm px-3 py-2 text-xs text-dark-on-surface"
              >
                <option value="SOP">SOP</option>
                <option value="Runbook">Runbook</option>
                <option value="SLA Guide">SLA Guide</option>
                <option value="Handbook">Handbook</option>
              </select>
            </div>
            {!uploadFile && (
              <textarea
                required
                rows={3}
                value={newPassage}
                onChange={(e) => setNewPassage(e.target.value)}
                placeholder="Sample policy passage text..."
                className="bg-dark-surface-container-low border border-dark-outline-variant rounded-sm p-2.5 text-xs text-dark-on-surface"
              />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="px-3.5 py-1.5 rounded-sm bg-dark-surface-container-low border border-dark-outline-variant text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium"
              >
                Add Demo Policy
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
