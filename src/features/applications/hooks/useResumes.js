import { useCallback, useEffect, useState } from 'react';
import { getDataSource } from '../../../services/dataSource';
import { useAuth } from '../../auth/useAuth';
import { useDemoMode } from '../../demo/useDemoMode';

export function useResumes(onResumesChanged) {
  const { user } = useAuth();
  const { isDemoMode, demoVersion } = useDemoMode();
  const userId = isDemoMode ? null : user?.id ?? null;
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isDemoMode && !userId) return;
    let active = true;
    void getDataSource({ isDemoMode, userId })
      .resumes.list()
      .then((list) => {
        if (active) {
          setResumes(list);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not load resumes.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [demoVersion, isDemoMode, reloadTick, userId]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const upload = useCallback(
    async (file, label) => {
      const created = await getDataSource({ isDemoMode, userId }).resumes.upload(file, label);
      setResumes((prev) => [created, ...prev]);
      return created;
    },
    [isDemoMode, userId],
  );

  const download = useCallback(
    async (resume) => {
      const signedUrl = await getDataSource({ isDemoMode, userId }).resumes.getDownloadUrl(
        resume.storagePath,
      );
      if (signedUrl) {
        window.open(signedUrl, '_blank', 'noopener,noreferrer');
      }
    },
    [isDemoMode, userId],
  );

  const remove = useCallback(
    async (resume) => {
      await getDataSource({ isDemoMode, userId }).resumes.remove(resume);
      setResumes((prev) => prev.filter((item) => item.id !== resume.id));
      await onResumesChanged?.();
    },
    [isDemoMode, onResumesChanged, userId],
  );

  return {
    resumes: isDemoMode || userId ? resumes : [],
    loading,
    error,
    reload,
    upload,
    download,
    remove,
  };
}
