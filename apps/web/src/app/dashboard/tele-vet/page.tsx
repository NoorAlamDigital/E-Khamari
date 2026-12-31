'use client';

import { useEffect, useState } from 'react';
import type { VetProfile } from '@ekhamari/shared';
import { Stethoscope, Video, PhoneCall, Star, CalendarCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  createVetAppointment,
  listVetAppointments,
  type VetAppointmentRecord,
} from '@/lib/firestore-service';

const VETS: VetProfile[] = [
  {
    id: 'v1',
    name: 'ডা. মাহফুজুর রহমান',
    specialty: 'ডেইরি গাভী ও প্রজনন বিশেষজ্ঞ',
    qualification: 'DVM, MS (Theriogenology)',
    experienceYears: 9,
    feeBdt: 300,
    availableOnline: true,
    rating: 4.9,
  },
  {
    id: 'v2',
    name: 'ডা. ফারজানা আক্তার',
    specialty: 'গবাদিপশুর পুষ্টি ও টিকা ব্যবস্থাপনা',
    qualification: 'DVM, MS (Animal Nutrition)',
    experienceYears: 6,
    feeBdt: 250,
    availableOnline: true,
    rating: 4.8,
  },
  {
    id: 'v3',
    name: 'ডা. তানভীর আহমেদ',
    specialty: 'ষাঁড় মোটাতাজাকরণ ও সংক্রামক রোগ',
    qualification: 'DVM (BAU)',
    experienceYears: 7,
    feeBdt: 200,
    availableOnline: false,
    rating: 4.7,
  },
];

export default function TeleVetPage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const [selectedVet, setSelectedVet] = useState<VetProfile>(VETS[0]);
  const [mode, setMode] = useState<'video' | 'audio'>('video');
  const [cattleTag, setCattleTag] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [scheduledDate, setScheduledDate] = useState('2027-01-01');
  const [appointments, setAppointments] = useState<VetAppointmentRecord[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void listVetAppointments(ownerId).then((loaded) => {
      if (active) setAppointments(loaded);
    });
    return () => {
      active = false;
    };
  }, [ownerId]);

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!symptoms.trim()) return;
    const appointmentCode = `VET-${Date.now().toString().slice(-4)}`;
    const appt = await createVetAppointment(
      ownerId,
      {
        ownerId: ownerId ?? 'local',
        appointmentCode,
        vetId: selectedVet.id,
        vetName: selectedVet.name,
        mode,
        cattleTag: cattleTag.trim() || 'সাধারণ পরামর্শ',
        symptoms: symptoms.trim(),
        scheduledDate,
        feeBdt: selectedVet.feeBdt,
        status: 'confirmed',
        createdAt: new Date().toISOString().slice(0, 10),
      },
      appointments
    );
    setAppointments([appt, ...appointments]);
    setCattleTag('');
    setSymptoms('');
    setNotice(`${selectedVet.name}-এর সাথে ${mode === 'video' ? 'ভিডিও' : 'অডিও'} অ্যাপয়েন্টমেন্ট বুক হয়েছে (${appt.appointmentCode})।`);
    setTimeout(() => setNotice(''), 5000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Stethoscope className="w-6 h-6 text-sky-600" />
          Tele-Vet Services (টেলি-ভেট সেবা)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          অভিজ্ঞ পশুচিকিৎসকের সাথে অডিও/ভিডিও পরামর্শের জন্য অ্যাপয়েন্টমেন্ট বুক করুন
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Vet List */}
        <div className="lg:col-span-7 space-y-4">
          {VETS.map((vet) => {
            const active = selectedVet.id === vet.id;
            return (
              <div
                key={vet.id}
                onClick={() => setSelectedVet(vet)}
                className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all ${
                  active
                    ? 'border-sky-500 ring-2 ring-sky-100'
                    : 'border-slate-200 hover:border-sky-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-slate-900">{vet.name}</h3>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          vet.availableOnline
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {vet.availableOnline ? 'অনলাইনে আছেন' : 'পরবর্তী স্লট'}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-sky-700 mt-1">{vet.qualification}</p>
                    <p className="text-xs text-slate-600 mt-1">
                      {vet.specialty} • অভিজ্ঞতা: {vet.experienceYears} বছর
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-extrabold text-slate-900">৳ {vet.feeBdt}</p>
                    <p className="text-xs text-amber-600 font-semibold inline-flex items-center gap-0.5">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {vet.rating}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Booking Form */}
        <form
          onSubmit={handleBook}
          className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 space-y-4 h-fit"
        >
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-sky-600" />
            অ্যাপয়েন্টমেন্ট বুক করুন
          </h2>
          <p className="text-xs text-slate-600 bg-sky-50 border border-sky-200 rounded-xl p-2.5">
            নির্বাচিত চিকিৎসক: <strong>{selectedVet.name}</strong> (ফি: ৳{selectedVet.feeBdt})
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('video')}
              className={`py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border ${
                mode === 'video'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              <Video className="w-4 h-4" />
              ভিডিও কল
            </button>
            <button
              type="button"
              onClick={() => setMode('audio')}
              className={`py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border ${
                mode === 'audio'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              <PhoneCall className="w-4 h-4" />
              অডিও কল
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">তারিখ</label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">পশুর ট্যাগ (ঐচ্ছিক)</label>
              <input
                type="text"
                placeholder="TAG-101"
                value={cattleTag}
                onChange={(e) => setCattleTag(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">সমস্যার বিবরণ *</label>
            <textarea
              rows={3}
              required
              placeholder="যেমন: জ্বর, খাওয়া কমিয়ে দিয়েছে..."
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
          >
            বুকিং নিশ্চিত করুন (৳ {selectedVet.feeBdt})
          </button>
          <p className="text-[11px] text-slate-400 text-center">
            অডিও/ভিডিও কল API (Agora/WebRTC) পরবর্তী ধাপে যুক্ত হবে।
          </p>
        </form>
      </div>

      {/* Appointments List */}
      {appointments.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-sm text-slate-900">
            আপনার বুক করা অ্যাপয়েন্টমেন্টসমূহ ({appointments.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {appointments.map((a) => (
              <div key={a.id} className="py-2.5 flex flex-wrap items-center justify-between text-xs gap-2">
                <div>
                  <span className="font-mono font-bold text-sky-700 mr-2">{a.appointmentCode}</span>
                  <span className="font-semibold text-slate-800">{a.vetName}</span>
                  <span className="text-slate-500 ml-2">
                    ({a.mode === 'video' ? 'ভিডিও' : 'অডিও'}) • {a.scheduledDate} • {a.cattleTag}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                  নিশ্চিত
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
