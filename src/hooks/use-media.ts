"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { MediaItem, MediaType, MediaCategory, TrackStatus } from "@prisma/client";
import { toast } from "sonner";
import { CreateMediaInput, MEDIA_PAGE_SIZE, UpdateMediaInput } from "@/lib/validations";

export interface MediaFilters {
  type?: MediaType;
  types?: MediaType[];
  category?: MediaCategory;
  status?: TrackStatus;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface MediaPage {
  items: MediaItem[];
  total: number;
  nextOffset: number | null;
}

export interface MediaStats {
  total: number;
  byStatus: Record<TrackStatus, number>;
}

function mediaUrl(filters: MediaFilters | undefined, limit: number, offset: number) {
  const queryParams = new URLSearchParams();

  if (filters?.type) queryParams.set("type", filters.type);
  if (filters?.types?.length) queryParams.set("types", filters.types.join(","));
  if (filters?.category) queryParams.set("category", filters.category);
  if (filters?.status) queryParams.set("status", filters.status);
  if (filters?.search) queryParams.set("search", filters.search);
  if (filters?.sortBy) queryParams.set("sortBy", filters.sortBy);
  if (filters?.sortOrder) queryParams.set("sortOrder", filters.sortOrder);
  queryParams.set("limit", String(limit));
  if (offset > 0) queryParams.set("offset", String(offset));

  return `/api/media?${queryParams.toString()}`;
}

async function fetchMediaPage(url: string): Promise<MediaPage> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch media");
  }
  return response.json();
}

// A single page, e.g. the dashboard's recent activity
export function useMediaPage(filters?: MediaFilters, limit = MEDIA_PAGE_SIZE) {
  return useQuery({
    queryKey: ["media", "page", filters, limit],
    queryFn: () => fetchMediaPage(mediaUrl(filters, limit, 0)),
    // Keep showing the previous results while a new search loads
    placeholderData: keepPreviousData,
    staleTime: 5000, // Consider data fresh for 5 seconds
  });
}

// Pages loaded one after another ("Load more")
export function useInfiniteMedia(filters?: MediaFilters) {
  return useInfiniteQuery({
    queryKey: ["media", "infinite", filters],
    queryFn: ({ pageParam }) =>
      fetchMediaPage(mediaUrl(filters, MEDIA_PAGE_SIZE, pageParam)),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    placeholderData: keepPreviousData,
    staleTime: 5000,
  });
}

export function useMediaStats() {
  return useQuery({
    queryKey: ["media", "stats"],
    queryFn: async (): Promise<MediaStats> => {
      const response = await fetch("/api/media/stats");
      if (!response.ok) {
        throw new Error("Failed to fetch media stats");
      }
      return response.json();
    },
    staleTime: 5000,
  });
}

export function useMediaItem(id: string) {
  return useQuery({
    queryKey: ["media", "item", id],
    queryFn: async (): Promise<MediaItem> => {
      const response = await fetch(`/api/media/${id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch media");
      }
      return response.json();
    },
    enabled: !!id,
    staleTime: 5000, // Consider data fresh for 5 seconds
  });
}

export function useCreateMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["createMedia"],
    mutationFn: async (data: CreateMediaInput): Promise<MediaItem> => {
      const response = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create media");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      toast.success("Added to tracking!");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useUpdateMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["updateMedia"],
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateMediaInput;
    }): Promise<{ item: MediaItem; updatedFields: string[] }> => {
      const response = await fetch(`/api/media/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update media");
      }

      const item = await response.json();
      const updatedFields = Object.keys(data);
      return { item, updatedFields };
    },
    onSuccess: ({ item, updatedFields }) => {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      if (updatedFields.length === 1) {
        const fieldLabels: Record<string, string> = {
          title: "Title",
          altTitles: "Alternative titles",
          description: "Description",
          websiteUrl: "Website",
          status: "Status",
          rating: "Rating",
          notes: "Notes",
          totalUnits: "Total episodes",
          imageUrl: "Image",
          type: "Type",
        };
        const fieldName = fieldLabels[updatedFields[0]] || updatedFields[0];
        toast.success(`${fieldName} on "${item.title}" updated`);
      } else {
        toast.success(`"${item.title}" updated`);
      }
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useUpdateProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["updateProgress"],
    mutationFn: async ({
      id,
      progress,
    }: {
      id: string;
      progress: number;
    }): Promise<MediaItem> => {
      // Add minimum delay so users can see feedback
      const [response] = await Promise.all([
        fetch(`/api/media/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ progress }),
        }),
        new Promise((resolve) => setTimeout(resolve, 300)),
      ]);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update progress");
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      if (data.status === "COMPLETED") {
        toast.success(`"${data.title}" completed! Great job!`);
      } else {
        toast.success(`Progress on "${data.title}" updated to ${data.progress}`);
      }
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["deleteMedia"],
    mutationFn: async ({ id, title }: { id: string; title: string }): Promise<string> => {
      const response = await fetch(`/api/media/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete media");
      }
      return title;
    },
    onSuccess: (title) => {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      toast.success(`"${title}" removed from tracking`);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
