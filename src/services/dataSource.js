import { supabase, supabaseConfigError } from '../lib/supabaseClient';
import {
  createDemoApplications,
  deleteDemoResume,
  ensureDemoApplicationsSeeded,
  fetchDemoJobsPage,
  getDemoResumes,
  getDemoSavedJobs,
  getDemoTargetSkills,
  loadDemoJobs,
  resetDemoData,
  saveDemoTargetSkills,
  toggleDemoSavedJob,
  uploadDemoResume,
} from './demo/demoSource';
import { fetchJobs } from './jobsApi';
import { createSupabaseApplications } from './supabase/applicationsApi';
import { getTargetSkills, getUserProfile, saveTargetSkills } from './supabase/profileApi';
import { deleteResume, getResumeDownloadUrl, listResumes, uploadResume } from './supabase/resumesApi';
import { getSavedJobs, importLegacySavedJobs, removeSavedJob, saveJob } from './supabase/savedJobsApi';

function requireClient() {
  if (!supabase) {
    throw new Error(supabaseConfigError ?? 'Supabase is not configured.');
  }
  return supabase;
}

export function createDemoDataSource(storage) {
  const apps = createDemoApplications(storage);
  return {
    mode: 'demo',
    applications: {
      list: async () => (storage ? apps.list() : ensureDemoApplicationsSeeded()),
      create: (input) => apps.create(input),
      update: (id, patch) => apps.update(id, patch),
      reorder: (patches) => apps.reorder(patches),
      remove: (id) => apps.remove(id),
    },
    resumes: {
      list: async () => getDemoResumes(storage),
      upload: async (file, label) => uploadDemoResume(file, label, storage),
      getDownloadUrl: async () => null,
      remove: async (resume) => deleteDemoResume(resume.id, storage),
    },
    savedJobs: {
      list: () => getDemoSavedJobs(),
      toggle: (job) => toggleDemoSavedJob(job),
    },
    profile: {
      getTargetSkills: async () => getDemoTargetSkills(),
      saveTargetSkills: async (skills) => saveDemoTargetSkills(skills),
    },
    jobs: {
      listPage: () => fetchDemoJobsPage(),
      loadDemoJobs: () => loadDemoJobs(),
    },
    reset: () => resetDemoData(storage),
  };
}

export const demoSource = createDemoDataSource();

export function createSupabaseDataSource(userId, client) {
  const resolveClient = () => client ?? requireClient();
  const apps = () => createSupabaseApplications(resolveClient(), userId);

  return {
    mode: 'supabase',
    applications: {
      list: () => apps().list(),
      create: (input) => apps().create(input),
      update: (id, patch) => apps().update(id, patch),
      reorder: (patches) => apps().reorder(patches),
      remove: (id) => apps().remove(id),
    },
    resumes: {
      list: () => listResumes(userId),
      upload: (file, label) => uploadResume(userId, file, label),
      getDownloadUrl: (storagePath) => getResumeDownloadUrl(storagePath),
      remove: (resume) => deleteResume(userId, resume),
    },
    savedJobs: {
      list: () => getSavedJobs(userId),
      save: (job) => saveJob(userId, job),
      remove: (jobId) => removeSavedJob(userId, jobId),
      importLegacy: (jobs) => importLegacySavedJobs(userId, jobs),
    },
    profile: {
      getProfile: () => getUserProfile(userId),
      getTargetSkills: () => getTargetSkills(userId),
      saveTargetSkills: (skills) => saveTargetSkills(userId, skills),
    },
    jobs: {
      listPage: (page, signal) => fetchJobs(page, signal),
    },
  };
}

export const supabaseSource = {
  forUser: (userId, client) => createSupabaseDataSource(userId, client),
  applications: createSupabaseApplications,
};

export function getDataSource({ isDemoMode, userId }) {
  if (isDemoMode) return demoSource;
  if (userId) return createSupabaseDataSource(userId);
  return {
    mode: 'guest',
    jobs: {
      listPage: (page, signal) => fetchJobs(page, signal),
    },
  };
}
