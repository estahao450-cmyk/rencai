/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  Building2, 
  Briefcase, 
  Users, 
  ChevronRight, 
  LayoutDashboard, 
  Search, 
  Plus, 
  MoreHorizontal, 
  Trash2, 
  Edit, 
  Eye, 
  Link2,
  Download,
  Filter,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { api } from './lib/api';
import { 
  Enterprise, 
  Job, 
  Student, 
  Industry, 
  City, 
  JobType, 
  JobStatus, 
  JobSource,
  Grade,
  StudentStatus,
  User,
  Role
} from './types';
import { 
  INDUSTRIES, 
  CITIES, 
  GRADES, 
  LEVELS,
  MOCK_ENTERPRISES, 
  MOCK_JOBS, 
  MOCK_STUDENTS 
} from './constants';

const getToday = () => new Date().toISOString().slice(0, 10);

const nextCode = (prefix: string, existingIds: string[], pad = 3) => {
  const maxNum = existingIds.reduce((max, id) => {
    if (!id.startsWith(prefix)) return max;
    const n = Number(id.slice(prefix.length));
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 0);
  return `${prefix}${String(maxNum + 1).padStart(pad, '0')}`;
};

const downloadCsv = (filename: string, header: string[], rows: (string | number | boolean | null | undefined)[][]) => {
  const esc = (v: string | number | boolean | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    const needsQuotes = /[",\n]/.test(s);
    const safe = s.replace(/"/g, '""');
    return needsQuotes ? `"${safe}"` : safe;
  };
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n') + '\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

// --- UI Components ---

const ConfirmBar = ({
  open,
  message,
  confirmText = '确认删除',
  cancelText = '取消',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  if (!open) return null;
  return (
    <div className="fixed top-4 left-1/2 z-[9999] w-[min(900px,calc(100vw-2rem))] -translate-x-1/2 pointer-events-auto">
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-red-700 font-medium">{message}</div>
          <div className="flex items-center gap-2">
            <Button variant="danger" size="sm" onClick={onConfirm}>
              {confirmText}
            </Button>
            <Button variant="outline" size="sm" onClick={onCancel}>
              {cancelText}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  className, 
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) => {
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700',
    secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
    outline: 'border border-gray-300 text-gray-700 hover:bg-gray-50',
    ghost: 'text-gray-600 hover:bg-gray-100',
    danger: 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg',
  };
  return (
    <button 
      className={cn(
        'inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

const Input = ({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input
    className={cn(
      'flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
);

const Select = ({ 
  options, 
  className, 
  ...props 
}: React.SelectHTMLAttributes<HTMLSelectElement> & { options: string[] }) => (
  <select
    className={cn(
      'flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    <option value="">全部</option>
    {options.map(opt => (
      <option key={opt} value={opt}>{opt}</option>
    ))}
  </select>
);

const SearchableSelect = ({
  options,
  value,
  onChangeValue,
  placeholder = '请选择',
  disabled,
  className,
}: {
  options: string[];
  value: string;
  onChangeValue: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | PointerEvent) => {
      const el = rootRef.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return options;
    return options.filter((opt) => opt.includes(q));
  }, [options, query]);

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <input
        value={query}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={() => !disabled && setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          if (!open) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        className={cn(
          'flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50'
        )}
      />

      {open && !disabled && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-gray-200 bg-white shadow-lg">
          <div className="max-h-56 overflow-y-auto py-1">
            <button
              type="button"
              className={cn(
                'w-full px-3 py-2 text-left text-sm hover:bg-gray-50',
                value === '' ? 'text-blue-600 font-medium' : 'text-gray-700'
              )}
              onClick={() => {
                onChangeValue('');
                setQuery('');
                setOpen(false);
              }}
            >
              全部
            </button>
            {filtered.map((opt) => (
              <button
                key={opt}
                type="button"
                className={cn(
                  'w-full px-3 py-2 text-left text-sm hover:bg-gray-50',
                  value === opt ? 'text-blue-600 font-medium' : 'text-gray-700'
                )}
                onClick={() => {
                  onChangeValue(opt);
                  setQuery(opt);
                  setOpen(false);
                }}
              >
                {opt}
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-sm text-gray-400">无匹配结果</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Tag-style input: press Enter to add a new tag; tags can be removed.
const TagInput = ({
  value,
  onChangeValue,
  placeholder,
  disabled,
}: {
  value: string; // stored as newline-separated tags
  onChangeValue: (next: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) => {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const tags = useMemo(
    () =>
      (value || '')
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean),
    [value]
  );

  const addTag = (raw: string) => {
    const nextTag = raw.trim().replace(/[，,]\s*$/, '');
    if (!nextTag) return;
    if (tags.includes(nextTag)) return;
    const next = [...tags, nextTag].join('\n');
    onChangeValue(next);
  };

  return (
    <div
      className={cn(
        'min-h-10 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-sm',
        'focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent',
        disabled && 'opacity-50 cursor-not-allowed bg-gray-50'
      )}
      onClick={() => {
        if (disabled) return;
        inputRef.current?.focus();
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        {tags.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 border border-gray-200 px-2.5 py-1 text-xs text-gray-700"
          >
            {t}
            {!disabled && (
              <button
                type="button"
                className="text-gray-500 hover:text-red-500"
                onClick={() => onChangeValue(tags.filter((x) => x !== t).join('\n'))}
                aria-label={`删除标签 ${t}`}
              >
                <X size={14} />
              </button>
            )}
          </span>
        ))}
        <input
          ref={inputRef}
          value={text}
          disabled={disabled}
          placeholder={tags.length ? '输入后按Enter添加' : placeholder || '输入后按Enter添加'}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag(text);
              setText('');
              return;
            }
            if (e.key === 'Backspace' && text === '' && tags.length > 0) {
              // Backspace with empty input removes the last tag
              e.preventDefault();
              onChangeValue(tags.slice(0, -1).join('\n'));
            }
          }}
          className="h-7 min-w-[120px] flex-1 bg-transparent px-1 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed"
        />
      </div>
      <div className="mt-2 text-[11px] text-gray-400">
        按 Enter 添加标签，Backspace 可删除上一个
      </div>
    </div>
  );
};

const Modal = ({ 
  isOpen, 
  onClose, 
  title, 
  children,
  footer
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  title: string; 
  children: React.ReactNode;
  footer?: React.ReactNode;
}) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-5xl bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          <div className="flex items-center justify-between px-6 py-4 border-bottom border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100">
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6">
            {children}
          </div>
          {footer && (
            <div className="px-6 py-4 bg-gray-50 border-top border-gray-100 flex justify-end gap-3">
              {footer}
            </div>
          )}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

// --- Pages ---

const EnterprisePool = ({ onNavigateToJobs }: { onNavigateToJobs: (entId: string) => void }) => {
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEnt, setSelectedEnt] = useState<Enterprise | null>(null);
  const [isDetail, setIsDetail] = useState(false);
  const [searchName, setSearchName] = useState('');
  const [searchIndustry, setSearchIndustry] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [rowDeleteId, setRowDeleteId] = useState<string | null>(null);
  const [rowDeleteOpen, setRowDeleteOpen] = useState(false);
  const [entForm, setEntForm] = useState<{
    name: string;
    level: string;
    industry: string;
    city: string;
    enableStatus: '启用' | '禁用';
    owner: string;
  }>({
    name: '',
    level: 'A',
    industry: '',
    city: '',
    enableStatus: '启用',
    owner: '',
  });

  useEffect(() => {
    let cancelled = false;
    api
      .get<any[]>('/api/enterprises')
      .then((rows) => {
        if (cancelled) return;
        const mapped: Enterprise[] = rows.map((r) => ({
          id: r.code, // use backend code as frontend id
          name: r.name,
          industry: r.industry,
          city: r.city,
          level: r.level,
          internJobCount: r.internJobCount ?? 0,
          fullTimeJobCount: r.fullTimeJobCount ?? 0,
          cooperationStatus: r.cooperationStatus ?? '合作中',
          enableStatus: r.enableStatus ?? '启用',
          owner: r.owner ?? '',
          updateTime: (r.updatedAt ? String(r.updatedAt).slice(0, 10) : getToday()),
          createTime: (r.createdAt ? String(r.createdAt).slice(0, 10) : getToday()),
        }));
        setEnterprises(mapped);
      })
      .catch((e) => {
        console.error(e);
        alert('企业数据加载失败，请确认后端已启动');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;
    const base = selectedEnt
      ? {
          name: selectedEnt.name,
          level: selectedEnt.level,
          industry: selectedEnt.industry,
          city: selectedEnt.city,
          enableStatus: selectedEnt.enableStatus,
          owner: selectedEnt.owner,
        }
      : {
          name: '',
          level: 'A',
          industry: '',
          city: '',
          enableStatus: '启用' as const,
          owner: '',
        };
    setEntForm(base);
  }, [isModalOpen, selectedEnt]);

  const filteredData = useMemo(() => {
    return enterprises.filter(ent => 
      ent.name.includes(searchName) &&
      (!searchIndustry || ent.industry === searchIndustry) &&
      (!searchCity || ent.city === searchCity)
    );
  }, [enterprises, searchName, searchIndustry, searchCity]);

  useEffect(() => {
    // Keep selection consistent with current data
    setSelectedIds((prev) => {
      const next = new Set<string>();
      for (const id of prev) if (enterprises.some((e) => e.id === id)) next.add(id);
      return next;
    });
  }, [enterprises]);

  const requestRowDelete = (id: string) => {
    const ent = enterprises.find(e => e.id === id);
    if (ent && (ent.internJobCount > 0 || ent.fullTimeJobCount > 0)) {
      alert('该企业数据已被引用，禁止删除');
      return;
    }
    setRowDeleteId(id);
    setRowDeleteOpen(true);
  };

  const handleEntSubmit = () => {
    if (isDetail) return;
    const name = entForm.name.trim();
    if (!name) return alert('请输入企业名称');
    if (!entForm.level) return alert('请选择企业等级');
    if (!entForm.industry) return alert('请选择行业');
    if (!entForm.city) return alert('请选择城市');

    const payload = {
      name,
      industry: entForm.industry,
      city: entForm.city,
      level: entForm.level,
      internJobCount: selectedEnt?.internJobCount ?? 0,
      fullTimeJobCount: selectedEnt?.fullTimeJobCount ?? 0,
      cooperationStatus: selectedEnt?.cooperationStatus ?? '合作中',
      enableStatus: entForm.enableStatus,
      owner: entForm.owner.trim(),
    };

    if (selectedEnt) {
      api
        .put<any>(`/api/enterprises/${selectedEnt.id}`, payload)
        .then((r) => {
          const updated: Enterprise = {
            id: r.code,
            name: r.name,
            industry: r.industry,
            city: r.city,
            level: r.level,
            internJobCount: r.internJobCount ?? 0,
            fullTimeJobCount: r.fullTimeJobCount ?? 0,
            cooperationStatus: r.cooperationStatus ?? '合作中',
            enableStatus: r.enableStatus ?? '启用',
            owner: r.owner ?? '',
            updateTime: (r.updatedAt ? String(r.updatedAt).slice(0, 10) : getToday()),
            createTime: (r.createdAt ? String(r.createdAt).slice(0, 10) : getToday()),
          };
          setEnterprises((prev) => prev.map((e) => (e.id === selectedEnt.id ? updated : e)));
          setIsModalOpen(false);
        })
        .catch((e) => {
          console.error(e);
          alert('企业保存失败');
        });
    } else {
      api
        .post<any>('/api/enterprises', payload)
        .then((r) => {
          const created: Enterprise = {
            id: r.code,
            name: r.name,
            industry: r.industry,
            city: r.city,
            level: r.level,
            internJobCount: r.internJobCount ?? 0,
            fullTimeJobCount: r.fullTimeJobCount ?? 0,
            cooperationStatus: r.cooperationStatus ?? '合作中',
            enableStatus: r.enableStatus ?? '启用',
            owner: r.owner ?? '',
            updateTime: (r.updatedAt ? String(r.updatedAt).slice(0, 10) : getToday()),
            createTime: (r.createdAt ? String(r.createdAt).slice(0, 10) : getToday()),
          };
          setEnterprises((prev) => [created, ...prev]);
          setIsModalOpen(false);
        })
        .catch((e) => {
          console.error(e);
          alert('企业新增失败');
        });
    }
  };

  const allVisibleSelected =
    filteredData.length > 0 && filteredData.every((e) => selectedIds.has(e.id));

  const toggleSelectAllVisible = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const e of filteredData) {
        if (checked) next.add(e.id);
        else next.delete(e.id);
      }
      return next;
    });
  };

  const confirmBatchDelete = () => {
    if (selectedIds.size === 0) {
      setBatchDeleteOpen(false);
      return;
    }
    const ids = Array.from(selectedIds);
    const selectedEnts = enterprises.filter((e) => ids.includes(e.id));
    const blocked = selectedEnts.filter((e) => e.internJobCount > 0 || e.fullTimeJobCount > 0);
    if (blocked.length > 0) {
      alert(`存在已被引用的企业，禁止删除（${blocked.map((b) => b.name).join('、')}）`);
      setBatchDeleteOpen(false);
      return;
    }
    setEnterprises((prev) => prev.filter((e) => !selectedIds.has(e.id)));
    setSelectedIds(new Set());
    setBatchDeleteOpen(false);
  };

  return (
    <div className="space-y-6">
      <ConfirmBar
        open={batchDeleteOpen}
        message={
          <>
            {selectedIds.size === 0 ? (
              <>请先勾选需要删除的企业数据</>
            ) : (
              <>
                是否确认删除已选 <span className="font-bold">{selectedIds.size}</span> 条企业数据？
              </>
            )}
          </>
        }
        onConfirm={confirmBatchDelete}
        onCancel={() => setBatchDeleteOpen(false)}
      />
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">企业资源池</h2>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setBatchDeleteOpen(true)}
          >
            批量删除
          </Button>
          <Button onClick={() => { setSelectedEnt(null); setIsDetail(false); setIsModalOpen(true); }}>
            新增企业
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-wrap gap-4 items-end">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">企业名称</label>
          <Input placeholder="模糊搜索" value={searchName} onChange={e => setSearchName(e.target.value)} className="w-48" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">行业</label>
          <SearchableSelect
            options={INDUSTRIES}
            value={searchIndustry}
            onChangeValue={setSearchIndustry}
            placeholder="模糊搜索"
            className="w-40"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">城市</label>
          <SearchableSelect
            options={CITIES}
            value={searchCity}
            onChangeValue={setSearchCity}
            placeholder="模糊搜索"
            className="w-40"
          />
        </div>
        <Button variant="outline" onClick={() => { setSearchName(''); setSearchIndustry(''); setSearchCity(''); }}>
          重置
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-bottom border-gray-100">
              <th className="px-4 py-3 w-10 text-center">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={(e) => toggleSelectAllVisible(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-12 text-center">序号</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">企业名称</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">企业等级</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">行业</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">地市</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">实习岗位</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">正式岗位</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">状态</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">负责人</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">更新时间</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredData.map((ent, idx) => (
              <tr key={ent.id} className="hover:bg-gray-50 transition-colors group">
                <td className="px-4 py-4 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(ent.id)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (checked) next.add(ent.id);
                        else next.delete(ent.id);
                        return next;
                      });
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
                <td className="px-4 py-4 text-sm text-gray-500 text-center">{idx + 1}</td>
                <td className="px-4 py-4 text-sm font-medium text-gray-900">{ent.name}</td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  <span className="px-2 py-0.5 bg-purple-50 text-purple-600 rounded text-[10px] font-bold">{ent.level}级</span>
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">{ent.industry}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{ent.city}</td>
                <td className="px-4 py-4 text-sm">
                  <button 
                    onClick={() => onNavigateToJobs(ent.id)}
                    className="text-blue-600 font-medium hover:underline"
                  >
                    {ent.internJobCount}
                  </button>
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">{ent.fullTimeJobCount}</td>
                <td className="px-4 py-4 text-sm">
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    ent.enableStatus === '启用' ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                  )}>
                    {ent.enableStatus}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">{ent.owner}</td>
                <td className="px-4 py-4 text-sm text-gray-500">{ent.updateTime}</td>
                <td className="px-4 py-4 text-sm text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedEnt(ent); setIsDetail(true); setIsModalOpen(true); }}>
                      查看
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedEnt(ent); setIsDetail(false); setIsModalOpen(true); }}>
                      编辑
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => requestRowDelete(ent.id)}>
                      删除
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={rowDeleteOpen}
        onClose={() => setRowDeleteOpen(false)}
        title="确认删除"
        footer={
          <>
            <Button variant="outline" onClick={() => setRowDeleteOpen(false)}>取消</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!rowDeleteId) return;
                api
                  .del<void>(`/api/enterprises/${rowDeleteId}`)
                  .then(() => {
                    setEnterprises((prev) => prev.filter((e) => e.id !== rowDeleteId));
                    setSelectedIds((prev) => {
                      const next = new Set(prev);
                      next.delete(rowDeleteId);
                      return next;
                    });
                    setRowDeleteOpen(false);
                  })
                  .catch((e) => {
                    console.error(e);
                    alert('删除失败');
                  });
              }}
            >
              确认删除
            </Button>
          </>
        }
      >
        <div className="text-sm text-gray-600">
          是否删除当前企业数据？该操作不可恢复。
        </div>
      </Modal>

      {/* Enterprise Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={isDetail ? '企业详情' : (selectedEnt ? '编辑企业' : '新增企业')}
        footer={!isDetail && (
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>取消</Button>
            <Button onClick={handleEntSubmit}>确定</Button>
          </>
        )}
      >
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">企业名称 <span className="text-red-500">*</span></label>
            <Input
              value={entForm.name}
              onChange={(e) => setEntForm((p) => ({ ...p, name: e.target.value }))}
              disabled={isDetail}
              maxLength={20}
              placeholder="请输入企业名称"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">企业等级 <span className="text-red-500">*</span></label>
            <Select
              options={LEVELS}
              value={entForm.level}
              onChange={(e) => setEntForm((p) => ({ ...p, level: e.target.value }))}
              disabled={isDetail}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">行业 <span className="text-red-500">*</span></label>
            <SearchableSelect
              options={INDUSTRIES}
              value={entForm.industry}
              onChangeValue={(v) => setEntForm((p) => ({ ...p, industry: v }))}
              placeholder="模糊搜索"
              disabled={isDetail}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">城市 <span className="text-red-500">*</span></label>
            <SearchableSelect
              options={CITIES}
              value={entForm.city}
              onChangeValue={(v) => setEntForm((p) => ({ ...p, city: v }))}
              placeholder="模糊搜索"
              disabled={isDetail}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">启用状态 <span className="text-red-500">*</span></label>
            <div className="flex items-center gap-4 h-10">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={entForm.enableStatus === '启用'}
                  onChange={() => setEntForm((p) => ({ ...p, enableStatus: '启用' }))}
                  disabled={isDetail}
                />
                <span className="text-sm">启用</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={entForm.enableStatus === '禁用'}
                  onChange={() => setEntForm((p) => ({ ...p, enableStatus: '禁用' }))}
                  disabled={isDetail}
                />
                <span className="text-sm">禁用</span>
              </label>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">负责人</label>
            <Input
              value={entForm.owner}
              onChange={(e) => setEntForm((p) => ({ ...p, owner: e.target.value }))}
              disabled={isDetail}
              placeholder="请输入负责人姓名"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

const JobManagement = ({ filterEntId }: { filterEntId?: string }) => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isDetail, setIsDetail] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [rowDeleteId, setRowDeleteId] = useState<string | null>(null);
  const [rowDeleteOpen, setRowDeleteOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [enterprisesForSelect, setEnterprisesForSelect] = useState<Enterprise[]>([]);
  
  // Form states for conditional fields
  const [formType, setFormType] = useState<JobType>('实习岗位');
  const [formSource, setFormSource] = useState<JobSource>('内部');
  const [jobForm, setJobForm] = useState<{
    enterpriseName: string;
    city: string;
    name: string;
    type: JobType;
    count: number;
    owner: string;
    source: JobSource;
    recommender: string;
    internStart: string;
    internEnd: string;
    canConvert: boolean;
    professionalRequirements: string;
    skillRequirements: string;
  }>({
    enterpriseName: '',
    city: '',
    name: '',
    type: '实习岗位',
    count: 0,
    owner: '',
    source: '内部',
    recommender: '',
    internStart: '',
    internEnd: '',
    canConvert: true,
    professionalRequirements: '',
    skillRequirements: '',
  });

  // Update form states when modal opens or selectedJob changes
  React.useEffect(() => {
    if (isModalOpen) {
      setFormType(selectedJob?.type || '实习岗位');
      setFormSource(selectedJob?.source || '内部');
    }
  }, [isModalOpen, selectedJob]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<any[]>('/api/enterprises')
      .then((rows) => {
        if (cancelled) return;
        const mapped: Enterprise[] = rows.map((r) => ({
          id: r.code,
          name: r.name,
          industry: r.industry,
          city: r.city,
          level: r.level,
          internJobCount: r.internJobCount ?? 0,
          fullTimeJobCount: r.fullTimeJobCount ?? 0,
          cooperationStatus: r.cooperationStatus ?? '合作中',
          enableStatus: r.enableStatus ?? '启用',
          owner: r.owner ?? '',
          updateTime: (r.updatedAt ? String(r.updatedAt).slice(0, 10) : getToday()),
          createTime: (r.createdAt ? String(r.createdAt).slice(0, 10) : getToday()),
        }));
        setEnterprisesForSelect(mapped.filter((e) => e.enableStatus === '启用'));
      })
      .catch((e) => console.error(e));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const qs = filterEntId ? `?enterpriseCode=${encodeURIComponent(filterEntId)}` : '';
    api
      .get<any[]>(`/api/jobs${qs}`)
      .then((rows) => {
        if (cancelled) return;
        const mapped: Job[] = rows.map((r) => ({
          id: r.code,
          enterpriseId: r.enterprise?.code || '',
          enterpriseName: r.enterprise?.name || '',
          city: r.city,
          name: r.name,
          type: r.type,
          count: r.count ?? 0,
          publisher: r.publisher ?? '',
          publishDate: r.publishDate ? String(r.publishDate) : getToday(),
          status: r.status ?? '空置',
          professionalRequirements: (r.professionalRequirements ? String(r.professionalRequirements) : '').split(/\s+/).filter(Boolean),
          skillRequirements: (r.skillRequirements ? String(r.skillRequirements) : '').split('\n').map((s: string) => s.trim()).filter(Boolean),
          internPeriod: r.internStart && r.internEnd ? [String(r.internStart), String(r.internEnd)] : undefined,
          canConvert: r.canConvert ?? undefined,
          owner: r.owner ?? '',
          source: r.source ?? '内部',
          recommender: r.recommender ?? undefined,
        }));
        setJobs(mapped);
      })
      .catch((e) => {
        console.error(e);
        alert('岗位数据加载失败，请确认后端已启动');
      });
    return () => {
      cancelled = true;
    };
  }, [filterEntId]);

  useEffect(() => {
    if (!isModalOpen) return;
    if (selectedJob) {
      setJobForm({
        enterpriseName: selectedJob.enterpriseName,
        city: selectedJob.city,
        name: selectedJob.name,
        type: selectedJob.type,
        count: selectedJob.count,
        owner: selectedJob.owner,
        source: selectedJob.source,
        recommender: selectedJob.recommender || '',
        internStart: selectedJob.internPeriod?.[0] || '',
        internEnd: selectedJob.internPeriod?.[1] || '',
        canConvert: selectedJob.canConvert ?? true,
        professionalRequirements: selectedJob.professionalRequirements.join(' '),
        skillRequirements: selectedJob.skillRequirements.join('\n'),
      });
    } else {
      const entName =
        filterEntId ? (enterprisesForSelect.find((e) => e.id === filterEntId)?.name || '') : '';
      setJobForm({
        enterpriseName: entName,
        city: '',
        name: '',
        type: '实习岗位',
        count: 0,
        owner: '',
        source: '内部',
        recommender: '',
        internStart: '',
        internEnd: '',
        canConvert: true,
        professionalRequirements: '',
        skillRequirements: '',
      });
    }
  }, [isModalOpen, selectedJob, filterEntId]);

  const handleJobSubmit = () => {
    if (isDetail) return;
    const name = jobForm.name.trim();
    const enterpriseName = jobForm.enterpriseName.trim();
    if (!enterpriseName) return alert('请选择企业名称');
    if (!jobForm.city) return alert('请选择城市');
    if (!name) return alert('请输入岗位名称');
    const today = getToday();
    const enterpriseCode =
      enterprisesForSelect.find((e) => e.name === enterpriseName)?.id || filterEntId || '';
    if (!enterpriseCode) return alert('未找到企业编码，请先创建企业');

    const payload = {
      enterpriseCode,
      city: jobForm.city,
      name,
      type: formType,
      count: Number(jobForm.count) || 0,
      publisher: selectedJob?.publisher || '系统管理员',
      publishDate: selectedJob?.publishDate || today,
      status: selectedJob?.status || '空置',
      professionalRequirements: jobForm.professionalRequirements,
      skillRequirements: jobForm.skillRequirements,
      internStart: formType === '实习岗位' ? (jobForm.internStart || null) : null,
      internEnd: formType === '实习岗位' ? (jobForm.internEnd || null) : null,
      canConvert: formType === '实习岗位' ? jobForm.canConvert : null,
      owner: jobForm.owner.trim() || '系统管理员',
      source: formSource,
      recommender: formSource === '外部推荐' ? jobForm.recommender.trim() : null,
    };

    if (selectedJob) {
      api
        .put<any>(`/api/jobs/${selectedJob.id}`, payload)
        .then((r) => {
          const updated: Job = {
            id: r.code,
            enterpriseId: r.enterprise?.code || enterpriseCode,
            enterpriseName: r.enterprise?.name || enterpriseName,
            city: r.city,
            name: r.name,
            type: r.type,
            count: r.count ?? 0,
            publisher: r.publisher ?? '',
            publishDate: r.publishDate ? String(r.publishDate) : today,
            status: r.status ?? '空置',
            professionalRequirements: (r.professionalRequirements ? String(r.professionalRequirements) : '').split(/\s+/).filter(Boolean),
            skillRequirements: (r.skillRequirements ? String(r.skillRequirements) : '').split('\n').map((s: string) => s.trim()).filter(Boolean),
            internPeriod: r.internStart && r.internEnd ? [String(r.internStart), String(r.internEnd)] : undefined,
            canConvert: r.canConvert ?? undefined,
            owner: r.owner ?? '',
            source: r.source ?? '内部',
            recommender: r.recommender ?? undefined,
          };
          setJobs((prev) => prev.map((j) => (j.id === selectedJob.id ? updated : j)));
          setIsModalOpen(false);
        })
        .catch((e) => {
          console.error(e);
          alert('岗位保存失败');
        });
    } else {
      api
        .post<any>('/api/jobs', payload)
        .then((r) => {
          const created: Job = {
            id: r.code,
            enterpriseId: r.enterprise?.code || enterpriseCode,
            enterpriseName: r.enterprise?.name || enterpriseName,
            city: r.city,
            name: r.name,
            type: r.type,
            count: r.count ?? 0,
            publisher: r.publisher ?? '',
            publishDate: r.publishDate ? String(r.publishDate) : today,
            status: r.status ?? '空置',
            professionalRequirements: (r.professionalRequirements ? String(r.professionalRequirements) : '').split(/\s+/).filter(Boolean),
            skillRequirements: (r.skillRequirements ? String(r.skillRequirements) : '').split('\n').map((s: string) => s.trim()).filter(Boolean),
            internPeriod: r.internStart && r.internEnd ? [String(r.internStart), String(r.internEnd)] : undefined,
            canConvert: r.canConvert ?? undefined,
            owner: r.owner ?? '',
            source: r.source ?? '内部',
            recommender: r.recommender ?? undefined,
          };
          setJobs((prev) => [created, ...prev]);
          setIsModalOpen(false);
        })
        .catch((e) => {
          console.error(e);
          alert('岗位新增失败');
        });
    }
  };

  // Search states
  const [searchId, setSearchId] = useState('');
  const [searchEnt, setSearchEnt] = useState(filterEntId || '');
  const [searchCity, setSearchCity] = useState('');
  const [searchType, setSearchType] = useState('');
  const [searchStatus, setSearchStatus] = useState('');

  const filteredData = useMemo(() => {
    return jobs.filter(job => 
      job.id.includes(searchId) &&
      (job.enterpriseName.includes(searchEnt) || job.enterpriseId === searchEnt) &&
      (!searchCity || job.city === searchCity) &&
      (!searchType || job.type === searchType) &&
      (!searchStatus || job.status === searchStatus)
    );
  }, [jobs, searchId, searchEnt, searchCity, searchType, searchStatus]);

  useEffect(() => {
    setSelectedIds((prev) => {
      const next = new Set<string>();
      for (const id of prev) if (jobs.some((j) => j.id === id)) next.add(id);
      return next;
    });
  }, [jobs]);

  const requestRowDelete = (id: string) => {
    const job = jobs.find(j => j.id === id);
    if (job && job.status !== '空置') {
      alert('空置以外的状态均不允许删除');
      return;
    }
    setRowDeleteId(id);
    setRowDeleteOpen(true);
  };

  const allVisibleSelected =
    filteredData.length > 0 && filteredData.every((j) => selectedIds.has(j.id));

  const toggleSelectAllVisible = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const j of filteredData) {
        if (checked) next.add(j.id);
        else next.delete(j.id);
      }
      return next;
    });
  };

  const confirmBatchDelete = () => {
    if (selectedIds.size === 0) {
      setBatchDeleteOpen(false);
      return;
    }
    const ids = Array.from(selectedIds);
    const selectedJobs = jobs.filter((j) => ids.includes(j.id));
    const blocked = selectedJobs.filter((j) => j.status !== '空置');
    if (blocked.length > 0) {
      alert(`空置以外的状态均不允许删除（${blocked.map((b) => b.id).join('、')}）`);
      setBatchDeleteOpen(false);
      return;
    }
    Promise.all(ids.map((id) => api.del<void>(`/api/jobs/${id}`)))
      .then(() => {
        setJobs((prev) => prev.filter((j) => !selectedIds.has(j.id)));
        setSelectedIds(new Set());
        setBatchDeleteOpen(false);
      })
      .catch((e) => {
        console.error(e);
        alert('批量删除失败');
      });
  };

  return (
    <div className="space-y-6">
      <ConfirmBar
        open={batchDeleteOpen}
        message={
          <>
            {selectedIds.size === 0 ? (
              <>请先勾选需要删除的岗位数据</>
            ) : (
              <>
                是否确认删除已选 <span className="font-bold">{selectedIds.size}</span> 条岗位数据？
              </>
            )}
          </>
        }
        onConfirm={confirmBatchDelete}
        onCancel={() => setBatchDeleteOpen(false)}
      />
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">岗位管理</h2>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setBatchDeleteOpen(true)}
          >
            批量删除
          </Button>
          <Button variant="outline" onClick={() => setIsImportOpen(true)}>导入</Button>
          <Button onClick={() => { setSelectedJob(null); setIsDetail(false); setIsModalOpen(true); }}>
            新增岗位
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-wrap gap-4 items-end">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">岗位ID</label>
          <Input placeholder="输入ID" value={searchId} onChange={e => setSearchId(e.target.value)} className="w-32" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">企业名称</label>
          <Input placeholder="模糊搜索" value={searchEnt} onChange={e => setSearchEnt(e.target.value)} className="w-40" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">城市</label>
          <SearchableSelect
            options={CITIES}
            value={searchCity}
            onChangeValue={setSearchCity}
            placeholder="模糊搜索"
            className="w-32"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">岗位类型</label>
          <Select options={['实习岗位', '正式岗位']} value={searchType} onChange={e => setSearchType(e.target.value)} className="w-32" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">状态</label>
          <Select options={['匹配中', '已满', '空置', '暂停']} value={searchStatus} onChange={e => setSearchStatus(e.target.value)} className="w-32" />
        </div>
        <Button variant="outline" onClick={() => { setSearchId(''); setSearchEnt(''); setSearchCity(''); setSearchType(''); setSearchStatus(''); }}>
          重置
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-bottom border-gray-100">
              <th className="px-4 py-3 w-10 text-center">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={(e) => toggleSelectAllVisible(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-12 text-center">序号</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">岗位ID</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">岗位名称</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">企业名称</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">城市</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">类型</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">数量</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">发布人</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">发布日期</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">状态</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredData.map((job, idx) => (
              <tr key={job.id} className="hover:bg-gray-50 transition-colors group">
                <td className="px-4 py-4 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(job.id)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (checked) next.add(job.id);
                        else next.delete(job.id);
                        return next;
                      });
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
                <td className="px-4 py-4 text-sm text-gray-500 text-center">{idx + 1}</td>
                <td className="px-4 py-4 text-sm font-mono text-gray-600">{job.id}</td>
                <td className="px-4 py-4 text-sm font-medium text-gray-900">{job.name}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{job.enterpriseName}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{job.city}</td>
                <td className="px-4 py-4 text-sm">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider',
                      job.type === '实习岗位'
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-indigo-100 text-indigo-700'
                    )}
                  >
                    {job.type}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm">
                  <button className="text-blue-600 font-medium hover:underline">{job.count}</button>
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">{job.publisher}</td>
                <td className="px-4 py-4 text-sm text-gray-500">{job.publishDate}</td>
                <td className="px-4 py-4 text-sm">
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    job.status === '匹配中' ? "bg-blue-100 text-blue-700" :
                    job.status === '已满' ? "bg-green-100 text-green-700" :
                    job.status === '空置' ? "bg-yellow-100 text-yellow-700" : "bg-gray-100 text-gray-600"
                  )}>
                    {job.status}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedJob(job); setIsDetail(true); setIsModalOpen(true); }}>
                      查看
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedJob(job); setIsDetail(false); setIsModalOpen(true); }}>
                      编辑
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => requestRowDelete(job.id)}>
                      删除
                    </Button>
                    <Button variant="ghost" size="sm" className="text-blue-500 hover:bg-blue-50">
                      推荐
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={rowDeleteOpen}
        onClose={() => setRowDeleteOpen(false)}
        title="确认删除"
        footer={
          <>
            <Button variant="outline" onClick={() => setRowDeleteOpen(false)}>取消</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!rowDeleteId) return;
                api
                  .del<void>(`/api/jobs/${rowDeleteId}`)
                  .then(() => {
                    setJobs((prev) => prev.filter((j) => j.id !== rowDeleteId));
                    setSelectedIds((prev) => {
                      const next = new Set(prev);
                      next.delete(rowDeleteId);
                      return next;
                    });
                    setRowDeleteOpen(false);
                  })
                  .catch((e) => {
                    console.error(e);
                    alert('删除失败');
                  });
              }}
            >
              确认删除
            </Button>
          </>
        }
      >
        <div className="text-sm text-gray-600">
          是否删除当前岗位数据？该操作不可恢复。
        </div>
      </Modal>

      <Modal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        title="导入岗位"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsImportOpen(false)}>关闭</Button>
            <Button
              onClick={() => {
                const header = [
                  '岗位ID',
                  '企业ID',
                  '企业名称',
                  '城市',
                  '岗位名称',
                  '类型(实习岗位/正式岗位)',
                  '数量',
                  '发布人',
                  '发布日期(YYYY-MM-DD)',
                  '状态(匹配中/已满/空置/暂停)',
                ];
                const example = [
                  'JOBxxx',
                  'ENTxxx',
                  '示例企业',
                  '深圳',
                  '前端开发实习生',
                  '实习岗位',
                  '5',
                  '张三',
                  getToday(),
                  '空置',
                ];
                const csv = `${header.join(',')}\n${example.join(',')}\n`;
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = '岗位导入模板.csv';
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
              }}
            >
              下载导入模板
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-gray-600">
          <div>请先下载导入模板，按模板格式补充数据后再进行导入。</div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-500">
            模板说明：当前为前端示例工程，仅提供模板下载引导；实际导入解析逻辑可后续接入接口/解析库实现。
          </div>
        </div>
      </Modal>

      {/* Job Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={isDetail ? '岗位详情' : (selectedJob ? '编辑岗位' : '新增岗位')}
        footer={!isDetail && (
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>取消</Button>
            <Button onClick={handleJobSubmit}>确定</Button>
          </>
        )}
      >
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">企业名称 <span className="text-red-500">*</span></label>
            <Select 
              options={enterprisesForSelect.map(e => e.name)} 
              value={jobForm.enterpriseName}
              onChange={(e) => setJobForm((p) => ({ ...p, enterpriseName: e.target.value }))}
              disabled={isDetail} 
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">城市 <span className="text-red-500">*</span></label>
            <SearchableSelect
              options={CITIES}
              value={jobForm.city}
              onChangeValue={(v) => setJobForm((p) => ({ ...p, city: v }))}
              placeholder="模糊搜索"
              disabled={isDetail}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">岗位名称 <span className="text-red-500">*</span></label>
            <Input
              value={jobForm.name}
              onChange={(e) => setJobForm((p) => ({ ...p, name: e.target.value }))}
              disabled={isDetail}
              maxLength={20}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">岗位类型 <span className="text-red-500">*</span></label>
            <Select 
              options={['实习岗位', '正式岗位']} 
              value={formType}
              disabled={isDetail} 
              onChange={(e) => {
                const v = e.target.value as JobType;
                setFormType(v);
                setJobForm((p) => ({ ...p, type: v }));
              }}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">岗位数量 <span className="text-red-500">*</span></label>
            <Input
              type="number"
              min={0}
              max={999}
              value={String(jobForm.count)}
              onChange={(e) => setJobForm((p) => ({ ...p, count: Number(e.target.value) }))}
              disabled={isDetail}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">岗位负责人</label>
            <Input
              value={jobForm.owner}
              onChange={(e) => setJobForm((p) => ({ ...p, owner: e.target.value }))}
              disabled={isDetail}
              maxLength={20}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">岗位来源 <span className="text-red-500">*</span></label>
            <Select 
              options={['外部推荐', '内部']} 
              value={formSource}
              disabled={isDetail} 
              onChange={(e) => {
                const v = e.target.value as JobSource;
                setFormSource(v);
                setJobForm((p) => ({ ...p, source: v }));
              }}
            />
          </div>
          
          {/* Conditional: Recommender */}
          {formSource === '外部推荐' && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">推荐人 <span className="text-red-500">*</span></label>
              <Input
                value={jobForm.recommender}
                onChange={(e) => setJobForm((p) => ({ ...p, recommender: e.target.value }))}
                disabled={isDetail}
                maxLength={20}
              />
            </div>
          )}

          {/* Conditional: Intern Fields */}
          {formType === '实习岗位' && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">实习周期 <span className="text-red-500">*</span></label>
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    className="flex-1"
                    value={jobForm.internStart}
                    onChange={(e) => setJobForm((p) => ({ ...p, internStart: e.target.value }))}
                    disabled={isDetail}
                  />
                  <span className="text-gray-400">~</span>
                  <Input
                    type="date"
                    className="flex-1"
                    value={jobForm.internEnd}
                    onChange={(e) => setJobForm((p) => ({ ...p, internEnd: e.target.value }))}
                    disabled={isDetail}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">是否可转正 <span className="text-red-500">*</span></label>
                <Select
                  options={['是', '否']}
                  value={jobForm.canConvert ? '是' : '否'}
                  onChange={(e) => setJobForm((p) => ({ ...p, canConvert: e.target.value === '是' }))}
                  disabled={isDetail}
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">专业要求</label>
            <Input
              value={jobForm.professionalRequirements}
              onChange={(e) => setJobForm((p) => ({ ...p, professionalRequirements: e.target.value }))}
              disabled={isDetail}
              placeholder="空格分隔"
            />
          </div>
          <div className="col-span-2 space-y-2">
            <label className="text-sm font-medium text-gray-700">技能要求</label>
            <textarea 
              className="w-full rounded-md border border-gray-300 p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              rows={3}
              value={jobForm.skillRequirements}
              onChange={(e) => setJobForm((p) => ({ ...p, skillRequirements: e.target.value }))}
              disabled={isDetail}
              placeholder="Enter分隔"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

const StudentManagement = ({ onNavigateToDetail }: { onNavigateToDetail?: (id: string) => void }) => {
  const [students, setStudents] = useState<Student[]>(MOCK_STUDENTS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRecommendOpen, setIsRecommendOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isDetail, setIsDetail] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [rowDeleteId, setRowDeleteId] = useState<string | null>(null);
  const [rowDeleteOpen, setRowDeleteOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [stuForm, setStuForm] = useState<{
    name: string;
    level: string;
    phone: string;
    school: string;
    major: string;
    grade: string;
    // 能力模型
    languageAbility: string;
    skillAttachments: string[];
    // 实习信息
    intentionCity: string;
    intentionJobType: string;
    intentionJob: string;
    acceptContact: boolean;
    entryTime: string;
    internshipHistory: string;
    // 能力模型：技能/兴趣
    skills: string;
    interests: string;
    // 校园实践 / 职业认知
    campusPractice: string;
    careerCognition: string;
  }>({
    name: '',
    level: 'A',
    phone: '',
    school: '',
    major: '',
    grade: '大三',
    languageAbility: '',
    skillAttachments: [],
    intentionCity: '',
    intentionJobType: '实习岗位',
    intentionJob: '',
    acceptContact: true,
    entryTime: '',
    internshipHistory: '',
    skills: '',
    interests: '',
    campusPractice: '',
    careerCognition: '',
  });

  useEffect(() => {
    if (!isModalOpen) return;
    if (selectedStudent) {
      setStuForm({
        name: selectedStudent.name,
        level: selectedStudent.level,
        phone: selectedStudent.phone,
        school: selectedStudent.school,
        major: selectedStudent.major,
        grade: selectedStudent.grade,
        languageAbility: selectedStudent.languageAbility || '',
        skillAttachments: selectedStudent.skillAttachments || [],
        intentionCity: selectedStudent.intentionCity,
        intentionJobType: selectedStudent.intentionJobType,
        intentionJob: selectedStudent.intentionJob,
        acceptContact: selectedStudent.acceptContact,
        entryTime: selectedStudent.entryTime,
        internshipHistory: selectedStudent.internshipHistory || '',
        skills: selectedStudent.skills.join('\n'),
        interests: selectedStudent.interests.join('\n'),
        campusPractice: selectedStudent.campusPractice || '',
        careerCognition: selectedStudent.careerCognition || '',
      });
    } else {
      setStuForm({
        name: '',
        level: 'A',
        phone: '',
        school: '',
        major: '',
        grade: '大三',
        languageAbility: '',
        skillAttachments: [],
        intentionCity: '',
        intentionJobType: '实习岗位',
        intentionJob: '',
        acceptContact: true,
        entryTime: '',
        internshipHistory: '',
        skills: '',
        interests: '',
        campusPractice: '',
        careerCognition: '',
      });
    }
  }, [isModalOpen, selectedStudent]);

  const handleStudentSubmit = () => {
    if (isDetail) return;
    const name = stuForm.name.trim();
    if (!name) return alert('请输入学生姓名');
    if (!stuForm.phone.trim()) return alert('请输入联系电话');
    if (!stuForm.school.trim()) return alert('请输入学校名称');
    if (!stuForm.major.trim()) return alert('请输入专业名称');
    if (!stuForm.intentionCity) return alert('请选择意向城市');
    if (!stuForm.intentionJob.trim()) return alert('请输入意向岗位');

    const today = getToday();
    const id = selectedStudent?.id || nextCode('STU', students.map((s) => s.id));
    const newStu: Student = {
      id,
      name,
      phone: stuForm.phone.trim(),
      school: stuForm.school.trim(),
      major: stuForm.major.trim(),
      grade: stuForm.grade as any,
      level: stuForm.level as any,
      intentionCity: stuForm.intentionCity as any,
      intentionJobType: stuForm.intentionJobType as any,
      intentionJob: stuForm.intentionJob.trim(),
      acceptContact: stuForm.acceptContact,
      entryTime: stuForm.entryTime || '随时',
      languageAbility: stuForm.languageAbility.trim() || undefined,
      skillAttachments: stuForm.skillAttachments.length ? stuForm.skillAttachments : undefined,
      internshipHistory: stuForm.internshipHistory.trim() || undefined,
      skills: stuForm.skills
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      interests: stuForm.interests
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      campusPractice: stuForm.campusPractice.trim() || undefined,
      careerCognition: stuForm.careerCognition.trim() || undefined,
      status: selectedStudent?.status || '待推荐',
      creator: selectedStudent?.creator || '系统管理员',
      updateTime: today,
    };

    if (selectedStudent) {
      setStudents((prev) => prev.map((s) => (s.id === selectedStudent.id ? newStu : s)));
    } else {
      setStudents((prev) => [newStu, ...prev]);
    }
    setIsModalOpen(false);
  };

  // Search states
  const [searchName, setSearchName] = useState('');
  const [searchSchool, setSearchSchool] = useState('');
  const [searchMajor, setSearchMajor] = useState('');

  const filteredData = useMemo(() => {
    return students.filter(stu => 
      stu.name.includes(searchName) &&
      stu.school.includes(searchSchool) &&
      stu.major.includes(searchMajor)
    );
  }, [students, searchName, searchSchool, searchMajor]);

  useEffect(() => {
    setSelectedIds((prev) => {
      const next = new Set<string>();
      for (const id of prev) if (students.some((s) => s.id === id)) next.add(id);
      return next;
    });
  }, [students]);

  const requestRowDelete = (id: string) => {
    const stu = students.find(s => s.id === id);
    if (stu && stu.status !== '待推荐') {
      alert('待推荐以外的状态均不允许删除');
      return;
    }
    setRowDeleteId(id);
    setRowDeleteOpen(true);
  };

  const allVisibleSelected =
    filteredData.length > 0 && filteredData.every((s) => selectedIds.has(s.id));

  const toggleSelectAllVisible = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const s of filteredData) {
        if (checked) next.add(s.id);
        else next.delete(s.id);
      }
      return next;
    });
  };

  const confirmBatchDelete = () => {
    if (selectedIds.size === 0) {
      setBatchDeleteOpen(false);
      return;
    }
    const ids = Array.from(selectedIds);
    const selectedStus = students.filter((s) => ids.includes(s.id));
    const blocked = selectedStus.filter((s) => s.status !== '待推荐');
    if (blocked.length > 0) {
      alert(`待推荐以外的状态均不允许删除（${blocked.map((b) => b.id).join('、')}）`);
      setBatchDeleteOpen(false);
      return;
    }
    setStudents((prev) => prev.filter((s) => !selectedIds.has(s.id)));
    setSelectedIds(new Set());
    setBatchDeleteOpen(false);
  };

  return (
    <div className="space-y-6">
      <ConfirmBar
        open={batchDeleteOpen}
        message={
          <>
            {selectedIds.size === 0 ? (
              <>请先勾选需要删除的学员数据</>
            ) : (
              <>
                是否确认删除已选 <span className="font-bold">{selectedIds.size}</span> 条学员数据？
              </>
            )}
          </>
        }
        onConfirm={confirmBatchDelete}
        onCancel={() => setBatchDeleteOpen(false)}
      />
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">学员管理</h2>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setBatchDeleteOpen(true)}
          >
            批量删除
          </Button>
          <Button variant="outline" onClick={() => setIsImportOpen(true)}>导入</Button>
          <Button
            variant="outline"
            onClick={() => {
              const header = [
                '学员ID',
                '姓名',
                '学员等级',
                '联系电话',
                '学校',
                '专业',
                '年级',
                '意向城市',
                '意向岗位类型',
                '意向岗位',
                '可入岗时间',
                '技能',
                '兴趣',
                '状态',
                '更新时间',
              ];
              const rows = filteredData.map((s) => [
                s.id,
                s.name,
                s.level,
                s.phone,
                s.school,
                s.major,
                s.grade,
                s.intentionCity,
                s.intentionJobType,
                s.intentionJob,
                s.entryTime,
                s.skills.join(' | '),
                s.interests.join(' | '),
                s.status,
                s.updateTime,
              ]);
              downloadCsv(`学员导出_${getToday()}.csv`, header, rows);
            }}
          >
            导出
          </Button>
          <Button onClick={() => { setSelectedStudent(null); setIsDetail(false); setIsModalOpen(true); }}>
            新增学员
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-wrap gap-4 items-end">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">学生姓名</label>
          <Input placeholder="输入姓名" value={searchName} onChange={e => setSearchName(e.target.value)} className="w-40" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">学校名称</label>
          <Input placeholder="输入学校" value={searchSchool} onChange={e => setSearchSchool(e.target.value)} className="w-40" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">专业名称</label>
          <Input placeholder="输入专业" value={searchMajor} onChange={e => setSearchMajor(e.target.value)} className="w-40" />
        </div>
        <Button variant="outline" onClick={() => { setSearchName(''); setSearchSchool(''); setSearchMajor(''); }}>
          重置
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-bottom border-gray-100">
              <th className="px-4 py-3 w-10 text-center">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={(e) => toggleSelectAllVisible(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-12 text-center">序号</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">学员ID</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">姓名</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">学员等级</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">学校</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">专业</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">意向城市</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">技能</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">兴趣</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">状态</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">更新时间</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredData.map((stu, idx) => (
              <tr key={stu.id} className="hover:bg-gray-50 transition-colors group">
                <td className="px-4 py-4 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(stu.id)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (checked) next.add(stu.id);
                        else next.delete(stu.id);
                        return next;
                      });
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
                <td className="px-4 py-4 text-sm text-gray-500 text-center">{idx + 1}</td>
                <td className="px-4 py-4 text-sm font-mono text-gray-600">{stu.id}</td>
                <td className="px-4 py-4 text-sm font-medium text-gray-900">{stu.name}</td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  <span className="px-2 py-0.5 bg-purple-50 text-purple-600 rounded text-[10px] font-bold">{stu.level}级</span>
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">{stu.school}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{stu.major}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{stu.intentionCity}</td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  <div className="flex flex-wrap gap-1 max-w-[150px]">
                    {stu.skills.map(s => <span key={s} className="px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px]">{s}</span>)}
                  </div>
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  <div className="flex flex-wrap gap-1 max-w-[150px]">
                    {stu.interests.map(i => <span key={i} className="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px]">{i}</span>)}
                  </div>
                </td>
                <td className="px-4 py-4 text-sm">
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    stu.status === '待推荐' ? "bg-yellow-100 text-yellow-700" :
                    stu.status === '已推荐' ? "bg-blue-100 text-blue-700" :
                    stu.status === '已入岗' ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                  )}>
                    {stu.status}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-gray-500">{stu.updateTime}</td>
                <td className="px-4 py-4 text-sm text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => { 
                      if (onNavigateToDetail) {
                        onNavigateToDetail(stu.id);
                      } else {
                        setSelectedStudent(stu); setIsDetail(true); setIsModalOpen(true);
                      }
                    }}>
                      查看
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { setSelectedStudent(stu); setIsDetail(false); setIsModalOpen(true); }}>
                      编辑
                    </Button>
                    <Button variant="ghost" size="sm" className="text-blue-500 hover:bg-blue-50" onClick={() => { setSelectedStudent(stu); setIsRecommendOpen(true); }}>
                      推荐
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => requestRowDelete(stu.id)}>
                      删除
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={rowDeleteOpen}
        onClose={() => setRowDeleteOpen(false)}
        title="确认删除"
        footer={
          <>
            <Button variant="outline" onClick={() => setRowDeleteOpen(false)}>取消</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!rowDeleteId) return;
                setStudents((prev) => prev.filter((s) => s.id !== rowDeleteId));
                setSelectedIds((prev) => {
                  const next = new Set(prev);
                  next.delete(rowDeleteId);
                  return next;
                });
                setRowDeleteOpen(false);
              }}
            >
              确认删除
            </Button>
          </>
        }
      >
        <div className="text-sm text-gray-600">
          是否删除当前学员数据？该操作不可恢复。
        </div>
      </Modal>

      <Modal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        title="导入学员"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsImportOpen(false)}>关闭</Button>
            <Button
              onClick={() => {
                const header = [
                  '学员ID',
                  '姓名',
                  '学员等级(A/B/C/D)',
                  '联系电话',
                  '学校',
                  '专业',
                  '年级(大一/大二/大三/大四)',
                  '意向城市',
                  '意向岗位类型(实习岗位/正式岗位)',
                  '意向岗位',
                  '可入岗时间(YYYY-MM-DD)',
                  '技能(用|分隔)',
                  '兴趣(用|分隔)',
                ];
                const example = [
                  'STUxxx',
                  '张三',
                  'A',
                  '13800138000',
                  '清华大学',
                  '计算机科学',
                  '大三',
                  '北京',
                  '实习岗位',
                  '前端开发',
                  getToday(),
                  'React|TypeScript|Tailwind',
                  '篮球|编程',
                ];
                downloadCsv('学员导入模板.csv', header, [example]);
              }}
            >
              下载导入模板
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-gray-600">
          <div>请先下载导入模板，按模板格式补充数据后再进行导入。</div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-500">
            模板说明：当前为前端示例工程，仅提供模板下载引导；实际导入解析逻辑可后续接入接口/解析库实现。
          </div>
        </div>
      </Modal>

      {/* Student Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={isDetail ? '学员详情' : (selectedStudent ? '编辑学员' : '新增学员')}
        footer={!isDetail && (
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>取消</Button>
            <Button onClick={handleStudentSubmit}>确定</Button>
          </>
        )}
      >
        <div className="space-y-6">
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 space-y-4">
            <h3 className="text-sm font-bold text-gray-900">基本信息</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">学员姓名 <span className="text-red-500">*</span></label>
                <Input
                  value={stuForm.name}
                  onChange={(e) => setStuForm((p) => ({ ...p, name: e.target.value }))}
                  disabled={isDetail}
                  maxLength={20}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">学员等级 <span className="text-red-500">*</span></label>
                <Select
                  options={LEVELS}
                  value={stuForm.level}
                  onChange={(e) => setStuForm((p) => ({ ...p, level: e.target.value }))}
                  disabled={isDetail}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">联系电话 <span className="text-red-500">*</span></label>
                <Input
                  value={stuForm.phone}
                  onChange={(e) => setStuForm((p) => ({ ...p, phone: e.target.value }))}
                  disabled={isDetail}
                  placeholder="请输入11位电话"
                  pattern="^1[3-9]\\d{9}$"
                  title="请输入正确的11位手机号码"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">学校名称 <span className="text-red-500">*</span></label>
                <Input
                  value={stuForm.school}
                  onChange={(e) => setStuForm((p) => ({ ...p, school: e.target.value }))}
                  disabled={isDetail}
                  maxLength={20}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">专业名称 <span className="text-red-500">*</span></label>
                <Input
                  value={stuForm.major}
                  onChange={(e) => setStuForm((p) => ({ ...p, major: e.target.value }))}
                  disabled={isDetail}
                  maxLength={20}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">年纪 <span className="text-red-500">*</span></label>
                <Select
                  options={GRADES}
                  value={stuForm.grade}
                  onChange={(e) => setStuForm((p) => ({ ...p, grade: e.target.value }))}
                  disabled={isDetail}
                />
              </div>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 space-y-4">
            <h3 className="text-sm font-bold text-gray-900">能力模型</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium text-gray-700">语言能力</label>
                <Input
                  value={stuForm.languageAbility}
                  onChange={(e) => setStuForm((p) => ({ ...p, languageAbility: e.target.value }))}
                  disabled={isDetail}
                  placeholder="例如：英语四六级（可补充具体情况）"
                />
              </div>
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium text-gray-700">技能附件</label>
                <div className="space-y-2">
                  <input
                    type="file"
                    multiple
                    disabled={isDetail}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      const list = e.currentTarget.files;
                      if (!list || list.length === 0) return;
                      const names: string[] = [];
                      for (let i = 0; i < list.length; i++) {
                        const f = list.item(i);
                        if (f) names.push(f.name);
                      }
                      if (names.length === 0) return;
                      setStuForm((p) => ({ ...p, skillAttachments: [...p.skillAttachments, ...names] }));
                      // Allow re-selecting the same file
                      e.currentTarget.value = '';
                    }}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
                  />
                  {stuForm.skillAttachments.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {stuForm.skillAttachments.map((name) => (
                        <span
                          key={name}
                          className="inline-flex items-center gap-2 rounded-full bg-gray-100 border border-gray-200 px-3 py-1 text-xs text-gray-700"
                        >
                          {name}
                          {!isDetail && (
                            <button
                              type="button"
                              className="text-gray-500 hover:text-red-500"
                              onClick={() => setStuForm((p) => ({ ...p, skillAttachments: p.skillAttachments.filter((n) => n !== name) }))}
                              aria-label={`移除附件 ${name}`}
                            >
                              <X size={14} />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-gray-400">未选择附件</div>
                  )}
                </div>
              </div>
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium text-gray-700">技能</label>
                <TagInput
                  value={stuForm.skills}
                  onChangeValue={(next) => setStuForm((p) => ({ ...p, skills: next }))}
                  disabled={isDetail}
                  placeholder="输入技能后按Enter添加"
                />
              </div>
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium text-gray-700">兴趣</label>
                <TagInput
                  value={stuForm.interests}
                  onChangeValue={(next) => setStuForm((p) => ({ ...p, interests: next }))}
                  disabled={isDetail}
                  placeholder="输入兴趣后按Enter添加"
                />
              </div>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 space-y-4">
            <h3 className="text-sm font-bold text-gray-900">实习信息</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">意向城市 <span className="text-red-500">*</span></label>
                <SearchableSelect
                  options={CITIES}
                  value={stuForm.intentionCity}
                  onChangeValue={(v) => setStuForm((p) => ({ ...p, intentionCity: v }))}
                  placeholder="模糊搜索"
                  disabled={isDetail}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">意向岗位 <span className="text-red-500">*</span></label>
                <Input
                  value={stuForm.intentionJob}
                  onChange={(e) => setStuForm((p) => ({ ...p, intentionJob: e.target.value }))}
                  disabled={isDetail}
                  maxLength={20}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">可入岗时间</label>
                <Input
                  type="date"
                  value={stuForm.entryTime}
                  onChange={(e) => setStuForm((p) => ({ ...p, entryTime: e.target.value }))}
                  disabled={isDetail}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">意向岗位类型</label>
                <Select
                  options={['实习岗位', '正式岗位']}
                  value={stuForm.intentionJobType}
                  onChange={(e) => setStuForm((p) => ({ ...p, intentionJobType: e.target.value }))}
                  disabled={isDetail}
                />
              </div>
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium text-gray-700">过往实习经历</label>
                <textarea
                  className="w-full rounded-md border border-gray-300 p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  rows={3}
                  value={stuForm.internshipHistory}
                  onChange={(e) => setStuForm((p) => ({ ...p, internshipHistory: e.target.value }))}
                  disabled={isDetail}
                  placeholder="填写过往实习/项目经历（例如：时间、公司/项目、职责与产出）"
                />
              </div>
              <div className="space-y-2 col-span-2">
                <label className="text-sm font-medium text-gray-700">是否接受企业联系</label>
                <Select
                  options={['是', '否']}
                  value={stuForm.acceptContact ? '是' : '否'}
                  onChange={(e) => setStuForm((p) => ({ ...p, acceptContact: e.target.value === '是' }))}
                  disabled={isDetail}
                />
              </div>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 space-y-4">
            <h3 className="text-sm font-bold text-gray-900">校园实践</h3>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                输入框
              </label>
              <textarea
                className="w-full rounded-md border border-gray-300 p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                rows={3}
                value={stuForm.campusPractice}
                onChange={(e) => setStuForm((p) => ({ ...p, campusPractice: e.target.value }))}
                disabled={isDetail}
                placeholder="提示：学生会 / 社团任职、志愿者活动、勤工俭学经历、组织协调与团队协作案例"
              />
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 space-y-4">
            <h3 className="text-sm font-bold text-gray-900">职业认知</h3>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                输入框
              </label>
              <textarea
                className="w-full rounded-md border border-gray-300 p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                rows={3}
                value={stuForm.careerCognition}
                onChange={(e) => setStuForm((p) => ({ ...p, careerCognition: e.target.value }))}
                disabled={isDetail}
                placeholder="提示：对目标行业 / 岗位的了解程度、职业规划清晰度、求职动机与稳定性"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Recommendation Modal */}
      <Modal 
        isOpen={isRecommendOpen} 
        onClose={() => setIsRecommendOpen(false)} 
        title="岗位推荐"
        footer={(
          <>
            <Button variant="outline" onClick={() => setIsRecommendOpen(false)}>取消</Button>
            <Button onClick={() => {
              if (selectedStudent) {
                setStudents(prev => prev.map(s => s.id === selectedStudent.id ? { ...s, status: '已推荐' } : s));
              }
              setIsRecommendOpen(false);
            }}>确定推荐</Button>
          </>
        )}
      >
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-gray-700">是否推荐：</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="recommend" defaultChecked />
              <span className="text-sm">是</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="recommend" />
              <span className="text-sm">否</span>
            </label>
          </div>
          <div className="space-y-3">
            <label className="text-sm font-medium text-gray-700">选择岗位：</label>
            <div className="border rounded-lg divide-y">
              {MOCK_JOBS.map(job => (
                <div key={job.id} className="p-3 flex items-center justify-between hover:bg-gray-50">
                  <div>
                    <div className="font-medium text-sm">{job.name}</div>
                    <div className="text-xs text-gray-500">{job.enterpriseName} · {job.city}</div>
                  </div>
                  <input type="radio" name="job-select" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

const InternManagement = ({ onNavigateToDetail }: { onNavigateToDetail: (id: string) => void }) => {
  const [interns, setInterns] = useState<Student[]>(MOCK_STUDENTS.filter(s => s.status === '已入岗'));
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);

  // Search states
  const [searchName, setSearchName] = useState('');
  const [searchSchool, setSearchSchool] = useState('');
  const [searchMajor, setSearchMajor] = useState('');

  const filteredData = useMemo(() => {
    return interns.filter(stu => 
      stu.name.includes(searchName) &&
      stu.school.includes(searchSchool) &&
      stu.major.includes(searchMajor)
    );
  }, [interns, searchName, searchSchool, searchMajor]);

  useEffect(() => {
    setSelectedIds((prev) => {
      const next = new Set<string>();
      for (const id of prev) if (interns.some((s) => s.id === id)) next.add(id);
      return next;
    });
  }, [interns]);

  const allVisibleSelected =
    filteredData.length > 0 && filteredData.every((s) => selectedIds.has(s.id));

  const toggleSelectAllVisible = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const s of filteredData) {
        if (checked) next.add(s.id);
        else next.delete(s.id);
      }
      return next;
    });
  };

  const confirmBatchDelete = () => {
    if (selectedIds.size === 0) {
      setBatchDeleteOpen(false);
      return;
    }
    setInterns((prev) => prev.filter((s) => !selectedIds.has(s.id)));
    setSelectedIds(new Set());
    setBatchDeleteOpen(false);
  };

  return (
    <div className="space-y-6">
      <ConfirmBar
        open={batchDeleteOpen}
        message={
          <>
            {selectedIds.size === 0 ? (
              <>请先勾选需要删除的实习生数据</>
            ) : (
              <>
                是否确认删除已选 <span className="font-bold">{selectedIds.size}</span> 条实习生数据？
              </>
            )}
          </>
        }
        onConfirm={confirmBatchDelete}
        onCancel={() => setBatchDeleteOpen(false)}
      />
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">实习生管理</h2>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setBatchDeleteOpen(true)}
          >
            批量删除
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const header = [
                '学员ID',
                '姓名',
                '联系电话',
                '学校',
                '专业',
                '年级',
                '意向岗位',
                '状态',
                '更新时间',
              ];
              const rows = filteredData.map((s) => [
                s.id,
                s.name,
                s.phone,
                s.school,
                s.major,
                s.grade,
                s.intentionJob,
                s.status,
                s.updateTime,
              ]);
              downloadCsv(`实习生导出_${getToday()}.csv`, header, rows);
            }}
          >
            导出
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-wrap gap-4 items-end">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">学生姓名</label>
          <Input placeholder="输入姓名" value={searchName} onChange={e => setSearchName(e.target.value)} className="w-40" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">学校名称</label>
          <Input placeholder="输入学校" value={searchSchool} onChange={e => setSearchSchool(e.target.value)} className="w-40" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500 uppercase">专业名称</label>
          <Input placeholder="输入专业" value={searchMajor} onChange={e => setSearchMajor(e.target.value)} className="w-40" />
        </div>
        <Button variant="outline" onClick={() => { setSearchName(''); setSearchSchool(''); setSearchMajor(''); }}>
          重置
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-bottom border-gray-100">
              <th className="px-4 py-3 w-10 text-center">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={(e) => toggleSelectAllVisible(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-12 text-center">序号</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">学员ID</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">姓名</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">学员等级</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">联系电话</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">学校</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">专业</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">年级</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">意向岗位</th>
              <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredData.map((stu, idx) => (
              <tr key={stu.id} className="hover:bg-gray-50 transition-colors group">
                <td className="px-4 py-4 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(stu.id)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (checked) next.add(stu.id);
                        else next.delete(stu.id);
                        return next;
                      });
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
                <td className="px-4 py-4 text-sm text-gray-500 text-center">{idx + 1}</td>
                <td className="px-4 py-4 text-sm font-mono text-gray-600">{stu.id}</td>
                <td className="px-4 py-4 text-sm font-medium text-gray-900">{stu.name}</td>
                <td className="px-4 py-4 text-sm text-gray-600">
                  <span className="px-2 py-0.5 bg-purple-50 text-purple-600 rounded text-[10px] font-bold">{stu.level}级</span>
                </td>
                <td className="px-4 py-4 text-sm text-gray-600">{stu.phone}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{stu.school}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{stu.major}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{stu.grade}</td>
                <td className="px-4 py-4 text-sm text-gray-600">{stu.intentionJob}</td>
                <td className="px-4 py-4 text-sm text-right">
                  <Button variant="ghost" size="sm" onClick={() => onNavigateToDetail(stu.id)}>
                    详情
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const InternDetail = ({ studentId, onBack }: { studentId: string, onBack: () => void }) => {
  const student = MOCK_STUDENTS.find(s => s.id === studentId);

  if (!student) return <div>未找到学员信息</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          返回
        </Button>
        <h2 className="text-2xl font-bold text-gray-900">实习生详情</h2>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Basic Info Card */}
        <div className="col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-blue-50 shadow-inner">
              <img src={student.avatar || `https://ui-avatars.com/api/?name=${student.name}&background=random`} alt={student.name} className="w-full h-full object-cover" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">{student.name}</h3>
              <p className="text-sm text-gray-500">{student.school} · {student.major}</p>
              <div className="mt-2">
                <span className="px-2 py-0.5 bg-purple-50 text-purple-600 rounded text-[10px] font-bold">{student.level}级学员</span>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap justify-center">
              {student.skills.map(skill => (
                <span key={skill} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded uppercase tracking-wider">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-gray-50">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">联系电话</span>
              <span className="text-gray-900 font-medium">{student.phone}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">年级</span>
              <span className="text-gray-900 font-medium">{student.grade}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">入岗时间</span>
              <span className="text-gray-900 font-medium">{student.entryTime}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">意向城市</span>
              <span className="text-gray-900 font-medium">{student.intentionCity}</span>
            </div>
          </div>
        </div>

        {/* Reports Section */}
        <div className="col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <CheckCircle2 size={20} className="text-blue-600" /> 工作汇报
            </h3>
            <div className="space-y-6">
              {student.reports?.map(report => (
                <div key={report.id} className="relative pl-6 border-l-2 border-blue-100 pb-6 last:pb-0">
                  <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-white border-2 border-blue-600" />
                  <div className="flex items-center justify-between mb-2">
                    <span className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider",
                      report.type === '日报' ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"
                    )}>
                      {report.type}
                    </span>
                    <span className="text-xs text-gray-400">{report.date}</span>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-700 leading-relaxed">{report.content}</p>
                    {report.summary && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-xs font-bold text-gray-500 uppercase mb-1">总结/计划</p>
                        <p className="text-sm text-gray-600 italic">{report.summary}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {(!student.reports || student.reports.length === 0) && (
                <div className="text-center py-12 text-gray-400">
                  <AlertCircle size={32} className="mx-auto mb-2 opacity-20" />
                  <p>暂无汇报记录</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Login Component ---

const Login = ({ onLogin }: { onLogin: (user: User) => void }) => {
  const [role, setRole] = useState<Role>('admin');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');

  const handleRoleChange = (newRole: Role) => {
    setRole(newRole);
    if (newRole === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else {
      setUsername('enterprise');
      setPassword('ent123');
    }
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'admin' && username === 'admin' && password === 'admin123') {
      onLogin({ username: 'admin', role: 'admin', name: '管理员', email: 'admin@talent.com' });
    } else if (role === 'enterprise' && username === 'enterprise' && password === 'ent123') {
      onLogin({ username: 'enterprise', role: 'enterprise', name: '企业用户', email: 'ent@enterprise.com' });
    } else {
      setError('账号或密码错误');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-8 space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200 mx-auto mb-4">
            <LayoutDashboard size={32} />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight">人才服务平台</h2>
          <p className="text-gray-500">请选择角色并登录</p>
        </div>

        {/* Role Switcher */}
        <div className="flex p-1 bg-gray-100 rounded-xl">
          <button
            onClick={() => handleRoleChange('admin')}
            className={cn(
              "flex-1 py-2 text-sm font-bold rounded-lg transition-all",
              role === 'admin' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
            )}
          >
            管理员
          </button>
          <button
            onClick={() => handleRoleChange('enterprise')}
            className={cn(
              "flex-1 py-2 text-sm font-bold rounded-lg transition-all",
              role === 'enterprise' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
            )}
          >
            企业端
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">账号</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                placeholder="请输入账号"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                placeholder="请输入密码"
                required
              />
            </div>
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-sm text-red-500 font-medium text-center"
            >
              {error}
            </motion.p>
          )}

          <Button type="submit" className="w-full py-3 text-lg font-bold">
            登录
          </Button>
        </form>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('enterprise');
  const [filterEntId, setFilterEntId] = useState<string | undefined>(undefined);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    if (loggedInUser.role === 'admin') {
      setActiveTab('enterprise');
    } else {
      setActiveTab('ent-jobs');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setActiveTab('enterprise');
  };

  const handleSwitchRole = () => {
    if (!user) return;
    const roles: Role[] = ['admin', 'enterprise', 'student'];
    const currentIndex = roles.indexOf(user.role);
    const nextIndex = (currentIndex + 1) % roles.length;
    const newRole = roles[nextIndex];
    
    const newUser: User = newRole === 'admin' 
      ? { username: 'admin', role: 'admin', name: '管理员', email: 'admin@talent.com' }
      : newRole === 'enterprise'
      ? { username: 'enterprise', role: 'enterprise', name: '企业用户', email: 'ent@enterprise.com' }
      : { username: 'student', role: 'student', name: '陈小明', email: 'stu@student.com' };
    
    setUser(newUser);
    setActiveTab(newRole === 'admin' ? 'enterprise' : (newRole === 'enterprise' ? 'ent-jobs' : 'stu-profile'));
    setFilterEntId(undefined);
  };

  const menuItems = [
    { id: 'enterprise', label: '企业资源池', icon: Building2, group: '管理端' },
    { id: 'jobs', label: '岗位管理', icon: Briefcase, group: '管理端' },
    { id: 'students', label: '学员管理', icon: Users, group: '管理端' },
    { id: 'ent-jobs', label: '岗位管理', icon: Briefcase, group: '企业端' },
    { id: 'interns', label: '实习生管理', icon: Users, group: '企业端' },
    { id: 'fulltime', label: '正式工管理', icon: Users, group: '企业端' },
    { id: 'stu-profile', label: '我的简历', icon: Users, group: '学员端' },
    { id: 'stu-jobs', label: '岗位推荐', icon: Briefcase, group: '学员端' },
    { id: 'stu-reports', label: '我的报告', icon: LayoutDashboard, group: '学员端' },
  ];

  const filteredMenuItems = useMemo(() => {
    if (!user) return [];
    const group = user.role === 'admin' ? '管理端' : (user.role === 'enterprise' ? '企业端' : '学员端');
    return menuItems.filter(item => item.group === group);
  }, [user]);

  const handleNavigateToJobs = (entId: string) => {
    setFilterEntId(entId);
    setActiveTab('jobs');
  };

  const handleNavigateToDetail = (stuId: string) => {
    setSelectedStudentId(stuId);
    setActiveTab('intern-detail');
  };

  const isInternDetail = activeTab === 'intern-detail';
  const effectiveActiveTab = isInternDetail ? 'interns' : activeTab;

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-right border-gray-200 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-200">
            <LayoutDashboard size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">人才服务</h1>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {filteredMenuItems.map(item => (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); setFilterEntId(undefined); }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                effectiveActiveTab === item.id 
                  ? "bg-blue-50 text-blue-700 shadow-sm" 
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <item.icon size={18} className={cn(effectiveActiveTab === item.id ? "text-blue-600" : "text-gray-400")} />
              {item.label}
              {effectiveActiveTab === item.id && (
                <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 bg-blue-600 rounded-full" />
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-top border-gray-100">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 group relative">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs uppercase">
              {user.name.substring(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-900 truncate">{user.name}</p>
              <p className="text-[10px] text-gray-500 truncate">{user.email}</p>
            </div>
            <button 
              onClick={handleLogout}
              className="opacity-0 group-hover:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-red-500 transition-all"
              title="退出登录"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-bottom border-gray-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>首页</span>
            <ChevronRight size={14} />
            <span className="text-gray-900 font-medium">
              {menuItems.find(i => i.id === effectiveActiveTab)?.label}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={handleSwitchRole}
              className="px-3 py-1.5 text-xs font-bold bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-all"
            >
              切换角色
            </button>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="全局搜索..." 
                className="pl-10 pr-4 py-2 bg-gray-100 border-transparent rounded-full text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all w-64 outline-none"
              />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'enterprise' && <EnterprisePool onNavigateToJobs={handleNavigateToJobs} />}
              {(activeTab === 'jobs' || activeTab === 'ent-jobs') && <JobManagement filterEntId={filterEntId} />}
              {activeTab === 'students' && <StudentManagement onNavigateToDetail={handleNavigateToDetail} />}
              {activeTab === 'interns' && <InternManagement onNavigateToDetail={handleNavigateToDetail} />}
              {activeTab === 'intern-detail' && selectedStudentId && (
                <InternDetail studentId={selectedStudentId} onBack={() => setActiveTab('interns')} />
              )}
              {activeTab === 'fulltime' && (
                <div className="flex flex-col items-center justify-center h-[60vh] text-gray-400 space-y-4">
                  <AlertCircle size={48} />
                  <p className="text-lg font-medium">正式工管理模块正在开发中...</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
