'use client';

import { useEffect, useState } from 'react';
import type { JobPosting, RakhalProfile } from '@ekhamari/shared';
import { Users, MapPin, Briefcase, CheckCircle2, Phone } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  createJobApplication,
  listJobApplications,
  type JobApplicationRecord,
} from '@/lib/firestore-service';

const INITIAL_RAKHALS: RakhalProfile[] = [
  {
    id: 'r1',
    name: 'মো. রফিকুল ইসলাম',
    district: 'মানিকগঞ্জ',
    experienceYears: 6,
    skills: ['দুধ দোহন', 'খাদ্য ব্যবস্থাপনা', 'প্রাথমিক চিকিৎসা'],
    expectedSalaryBdt: 14000,
    available: true,
    phone: '01722-111222',
  },
  {
    id: 'r2',
    name: 'আব্দুল হাকিম',
    district: 'পাবনা',
    experienceYears: 4,
    skills: ['মোটাতাজাকরণ', 'ঘাস চাষ', 'গোয়াল পরিষ্কার'],
    expectedSalaryBdt: 12000,
    available: true,
    phone: '01833-444555',
  },
  {
    id: 'r3',
    name: 'সোহেল রানা',
    district: 'সিরাজগঞ্জ',
    experienceYears: 8,
    skills: ['ডেইরি ম্যানেজমেন্ট', 'মিল্কিং মেশিন', 'বাছুরের যত্ন'],
    expectedSalaryBdt: 16500,
    available: false,
    phone: '01944-666777',
  },
];

const INITIAL_JOBS: JobPosting[] = [
  {
    id: 'j1',
    farmName: 'SFAS ডেইরি এগ্রো',
    location: 'সাভার, ঢাকা',
    title: 'অভিজ্ঞ ডেইরি রাখাল প্রয়োজন (২০টি গাভী)',
    salaryBdt: 15000,
    accommodation: true,
    postedDate: '2026-12-29',
    requirements: 'দুধ দোহন ও রেশন অনুযায়ী খাওয়ানোর অভিজ্ঞতা থাকতে হবে।',
  },
  {
    id: 'j2',
    farmName: 'গ্রিন এগ্রো ফ্যাটেনিং ফার্ম',
    location: 'সাটুরিয়া, মানিকগঞ্জ',
    title: 'ষাঁড় মোটাতাজাকরণ খামার কর্মী',
    salaryBdt: 13000,
    accommodation: true,
    postedDate: '2026-12-30',
    requirements: 'থাকা-খাওয়া ফ্রি, পরিশ্রমী ও সৎ প্রার্থী অগ্রাধিকার।',
  },
];

export default function RakhalPage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const [tab, setTab] = useState<'workers' | 'jobs'>('workers');
  const [applications, setApplications] = useState<JobApplicationRecord[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void listJobApplications(ownerId).then((loaded) => {
      if (!active) return;
      setApplications(loaded);
      setAppliedJobIds(loaded.map((a) => a.jobId));
    });
    return () => {
      active = false;
    };
  }, [ownerId]);

  async function applyJob(job: JobPosting) {
    if (appliedJobIds.includes(job.id)) return;
    const created = await createJobApplication(
      ownerId,
      {
        ownerId: ownerId ?? 'local',
        jobId: job.id,
        jobTitle: job.title,
        farmName: job.farmName,
        salaryBdt: job.salaryBdt,
        status: 'applied',
        appliedAt: new Date().toISOString().slice(0, 10),
      },
      applications
    );
    setApplications((prev) => [created, ...prev]);
    setAppliedJobIds((prev) => [...prev, job.id]);
    setNotice(`"${job.title}" পদে আপনার আবেদন সফলভাবে পাঠানো হয়েছে।`);
    setTimeout(() => setNotice(''), 4000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-rose-600" />
          Amar Rakhal (আমার রাখাল)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          দক্ষ রাখাল ও খামার কর্মী খুঁজুন অথবা খামারের কাজের বিজ্ঞপ্তিতে আবেদন করুন
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-200/70">
        <button
          type="button"
          onClick={() => setTab('workers')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'workers' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
          }`}
        >
          দক্ষ রাখাল / কর্মী ({INITIAL_RAKHALS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('jobs')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'jobs' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
          }`}
        >
          কাজের বিজ্ঞপ্তি ({INITIAL_JOBS.length})
        </button>
      </div>

      {tab === 'workers' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {INITIAL_RAKHALS.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{r.name}</h3>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      r.available
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {r.available ? 'কাজের জন্য প্রস্তুত' : 'বর্তমানে কর্মরত'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {r.district} • অভিজ্ঞতা: {r.experienceYears} বছর
                </p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {r.skills.map((skill) => (
                    <span
                      key={skill}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-slate-500">প্রত্যাশিত বেতন</p>
                  <p className="font-bold text-slate-900">৳ {r.expectedSalaryBdt.toLocaleString()}/মাস</p>
                </div>
                <a
                  href={`tel:${r.phone}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  কল করুন
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {INITIAL_JOBS.map((job) => {
            const applied = appliedJobIds.includes(job.id);
            return (
              <div
                key={job.id}
                className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full">
                      <Briefcase className="w-3.5 h-3.5" />
                      {job.farmName}
                    </span>
                    {job.accommodation && (
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        থাকা-খাওয়া ফ্রি
                      </span>
                    )}
                    <span className="text-xs text-slate-400">{job.postedDate}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{job.title}</h3>
                  <p className="text-xs text-slate-600">{job.requirements}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {job.location} • বেতন: <strong>৳ {job.salaryBdt.toLocaleString()}/মাস</strong>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={applied}
                  onClick={() => applyJob(job)}
                  className={`px-5 py-2.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                    applied
                      ? 'bg-emerald-100 text-emerald-800 cursor-default'
                      : 'bg-rose-600 text-white hover:bg-rose-700'
                  }`}
                >
                  {applied ? 'আবেদন সম্পন্ন ✓' : 'আবেদন করুন'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
