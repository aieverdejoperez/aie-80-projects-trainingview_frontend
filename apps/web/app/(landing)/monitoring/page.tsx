import { Activity, ArrowUpRight, ChevronRight, Play } from 'lucide-react';
import Image from 'next/image';
import './monitoring.css';

export const metadata = {
  title: 'Athlete Monitoring | TrainingView',
  description: 'Elite Platform for Athlete Monitoring & Analytics',
};

export default function MonitoringPage() {
  return (
    <div className="monitoring-page font-sans">
      <div className="monitoring-grid">
        {/* Main Text Area - Top Left (Spans 2 cols, 2 rows) */}
        <div className="monitoring-text-area">
          <div className="mb-6">
            <span className="monitoring-pill-outline border-purple-500/30 bg-purple-500/10 text-purple-300">
              <Activity size={14} /> ELITE PERFORMANCE
            </span>
          </div>
          <h1 className="mb-6 text-white text-5xl font-bold tracking-tight">
            Elite Platform
            <br />
            for Athlete Monitoring
            <br />
            &amp; Analytics
          </h1>
          <p className="mb-10 text-lg max-w-md text-gray-400">
            Optimize performance and reduce injury risks with enterprise-grade data tracking,
            real-time load management, and comprehensive analytics for high-performance teams.
          </p>

          <div className="flex items-center gap-4 mb-12">
            <button className="monitoring-btn-primary bg-purple-600 hover:bg-purple-700">
              Request Demo <ArrowUpRight size={18} />
            </button>
            <button className="monitoring-btn-secondary text-gray-200 bg-white/5 hover:bg-white/10 border border-white/10">
              Explore Features
            </button>

            <div className="ml-8 flex items-center gap-4">
              <div className="monitoring-avatar-group">
                <Image
                  src="/landing-monitoring/coach.jpg"
                  alt="Coach"
                  width={40}
                  height={40}
                  className="monitoring-avatar"
                />
                <Image
                  src="/landing-monitoring/sprint.jpg"
                  alt="Athlete"
                  width={40}
                  height={40}
                  className="monitoring-avatar"
                />
                <Image
                  src="/landing-monitoring/tablet.jpg"
                  alt="Data"
                  width={40}
                  height={40}
                  className="monitoring-avatar"
                />
              </div>
              <div className="text-sm font-semibold leading-tight">
                <div className="text-white">500+</div>
                <div className="text-[var(--text-muted)] text-xs uppercase">Elite Clubs</div>
              </div>
            </div>
          </div>
        </div>

        {/* Top Right Middle - Sprint Athlete */}
        <div className="monitoring-card col-span-1 row-span-1 aspect-square relative">
          <Image
            src="/landing-monitoring/sprint.jpg"
            alt="Athlete Sprints"
            fill
            className="object-cover object-center"
          />
          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 to-transparent">
            <div className="flex flex-wrap gap-2">
              <span className="monitoring-pill-glass bg-white text-black font-bold border-none">
                GPS LOAD
              </span>
              <span className="monitoring-pill-glass border-white/20">SPRINTS</span>
              <span className="monitoring-pill-glass border-white/20">HSR</span>
              <span className="monitoring-pill-glass border-white/20">ACCEL</span>
            </div>
          </div>
        </div>

        {/* Top Right Most - Sports Scientist */}
        <div className="monitoring-card monitoring-card-dark col-span-1 row-span-1 p-6 flex flex-col justify-between aspect-square border border-white/5">
          <div className="flex justify-between items-start">
            <span className="monitoring-pill-white bg-green-500/10 text-green-400 border border-green-500/20">
              ONLINE
            </span>
            <div className="w-16 h-16 rounded-full overflow-hidden border-4 border-gray-800 relative">
              <Image
                src="/landing-monitoring/coach.jpg"
                alt="Coach Profile"
                fill
                className="object-cover"
              />
            </div>
          </div>
          <div className="flex justify-between items-end">
            <div>
              <h3 className="text-xl font-bold mb-1 text-white">Dr. James</h3>
              <p className="text-sm text-gray-400">Head of Performance</p>
            </div>
            <button
              type="button"
              className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors text-white"
            >
              <ArrowUpRight size={20} />
            </button>
          </div>
        </div>

        {/* Middle Right - Yellow Card */}
        <div className="monitoring-card monitoring-card-yellow col-span-1 row-span-1 p-6 flex flex-col justify-center aspect-square shadow-[inset_0_2px_10px_rgba(255,255,255,0.3)] bg-gradient-to-br from-yellow-400 to-yellow-500">
          <h2 className="text-3xl font-bold mb-4 leading-tight text-black tracking-tight">
            TRACK
            <br />
            METRICS LIVE
          </h2>
          <p className="text-sm font-medium text-black/70">
            Monitor heart rate, distance, and high-speed running metrics live from the sidelines.
          </p>
        </div>

        {/* Middle Right Most - Live Match */}
        <div className="monitoring-card monitoring-card-purple col-span-1 row-span-1 p-6 flex flex-col aspect-square relative bg-gradient-to-br from-purple-600 to-indigo-700">
          <div className="flex items-center gap-2 mb-4">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
            </span>
            <span className="font-bold tracking-wide text-sm text-white">LIVE MATCH DATA</span>
          </div>
          <div className="flex-1 relative rounded-xl overflow-hidden mt-2 border border-white/10">
            <Image
              src="/landing-monitoring/match.jpg"
              alt="Live Match"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/30 transition-colors cursor-pointer group">
              <button
                type="button"
                className="monitoring-play-btn group-hover:scale-110 transition-transform bg-white/20 border border-white/30"
              >
                <Play size={20} className="text-white ml-1" fill="currentColor" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Left - Recovery */}
        <div className="monitoring-card col-span-1 aspect-square relative">
          <Image
            src="/landing-monitoring/recovery.jpg"
            alt="Athlete Recovery"
            fill
            className="object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
            <span className="monitoring-pill-white text-blue-600 mb-3 bg-blue-50">Readiness</span>
            <p className="text-white font-medium text-lg">Daily Recovery &amp; Status</p>
          </div>
        </div>

        {/* Bottom Middle - Tablet Data */}
        <div className="monitoring-card col-span-1 aspect-square relative">
          <Image
            src="/landing-monitoring/tablet.jpg"
            alt="Performance Data"
            fill
            className="object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex flex-wrap gap-2">
            <span className="monitoring-pill-outline bg-black/50 border-white/20 backdrop-blur-md">
              HRV <ArrowUpRight size={14} className="opacity-50" />
            </span>
            <span className="monitoring-pill-outline bg-black/50 border-white/20 backdrop-blur-md">
              RPE <ArrowUpRight size={14} className="opacity-50" />
            </span>
            <span className="monitoring-pill-outline bg-black/50 border-white/20 backdrop-blur-md mt-1">
              WELLNESS <ArrowUpRight size={14} className="opacity-50" />
            </span>
          </div>
        </div>

        {/* Bottom Right - Gym Workout / S&C */}
        <div className="monitoring-card bg-[#0f172a] border border-slate-800 col-span-2 relative overflow-hidden flex items-center h-full">
          <div className="absolute inset-y-0 right-0 w-2/3">
            <Image
              src="/landing-monitoring/lift.jpg"
              alt="Strength & Conditioning"
              fill
              className="object-cover object-right opacity-60 mix-blend-luminosity"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0f172a] via-[#0f172a]/80 to-transparent" />
          </div>

          <div className="relative z-10 p-8 w-full max-w-[65%] flex flex-col h-full justify-between">
            <div className="flex items-center justify-between text-gray-300 w-full mb-8">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
                <span className="font-semibold text-sm tracking-wide">
                  Strength &amp; Conditioning
                </span>
              </div>
            </div>

            <div className="mt-auto">
              <h3 className="text-2xl font-bold text-white mb-6 leading-tight">
                Centralize all your strength and conditioning data.
              </h3>

              <div className="flex bg-white/5 backdrop-blur-md rounded-full p-1 border border-white/10 shadow-lg">
                <input
                  type="email"
                  placeholder="Enter work email"
                  className="bg-transparent border-none outline-none px-4 flex-1 text-white placeholder-gray-500 text-sm"
                />
                <button
                  type="button"
                  className="bg-blue-600 text-white px-6 py-2 rounded-full text-sm font-semibold hover:bg-blue-500 transition-colors shadow-md"
                >
                  Get access
                </button>
              </div>
            </div>
          </div>

          <div className="absolute top-8 right-8 z-10">
            <button
              type="button"
              className="flex items-center gap-1 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors bg-blue-500/10 px-3 py-1.5 rounded-full border border-blue-500/20"
            >
              View Reports <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
