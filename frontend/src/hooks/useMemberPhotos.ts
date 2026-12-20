import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type Member = { id: string; updatedAt: string };
type Photo = { id: string; avatarUrl: string | null };
type Cache = Map<string, Member & Photo>;
// Five full-size photos stay below 3.4 MB even after Base64 encoding.
const batchSize = 5;

// Keep images out of the regularly refreshed rankings and attendance data.
// A changed profile version invalidates the cached portrait, including removals.
export function useMemberPhotos(members?: Member[]) {
  const cache = useRef<Cache>(new Map());
  const [photos, setPhotos] = useState<Cache>(new Map());
  const { user, syncProfile } = useAuth();
  useEffect(() => {
    if (!members) return;
    let active = true;
    async function load(rows: Member[]) {
      const changed = rows.filter(
        (m) => cache.current.get(m.id)?.updatedAt !== m.updatedAt,
      );
      for (let i = 0; i < changed.length; i += batchSize) {
        const batch = changed.slice(i, i + batchSize);
        const ids = batch.map((m) => encodeURIComponent(m.id)).join(",");
        const result = await api
          .get<{ photos: Photo[] }>("/api/profiles/photos?ids=" + ids)
          .catch(() => null);
        if (!active) return;
        // Failed batches are retried on the next list refresh.
        for (const member of batch) {
          const photo = result?.photos.find((p) => p.id === member.id);
          if (photo)
            cache.current.set(member.id, {
              ...member,
              avatarUrl: photo.avatarUrl,
            });
          else cache.current.delete(member.id);
        }
        setPhotos(new Map(cache.current));
      }
    }
    void load(members);
    return () => {
      active = false;
    };
  }, [members]);

  const mine = user && photos.get(user.id);
  useEffect(() => {
    if (mine && user && mine.avatarUrl !== user.avatarUrl)
      syncProfile({ ...user, avatarUrl: mine.avatarUrl });
  }, [mine, user, syncProfile]);
  return photos;
}
