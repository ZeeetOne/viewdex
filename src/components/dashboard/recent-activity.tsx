"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { MediaCard } from "@/components/media/media-card";
import { MediaForm } from "@/components/media/media-form";
import { MediaDetailDialog } from "@/components/media/media-detail-dialog";
import { useMediaPage } from "@/hooks/use-media";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useMediaFormState } from "@/hooks/use-media-form-draft";
import { MediaItem } from "@prisma/client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";

export function RecentActivity() {
  const {
    open: showForm,
    editMedia,
    openForm,
    closeForm: handleCloseForm,
  } = useMediaFormState("recent-activity");
  const [showDetail, setShowDetail] = useState(false);
  const [detailMedia, setDetailMedia] = useState<MediaItem | null>(null);
  const [search, setSearch] = useState("");

  const query = useDebouncedValue(search.trim());
  const isSearching = query.length > 0;

  // Only the 6 most recent entries, or the first page of search results,
  // instead of the whole list
  const { data, isLoading, isPlaceholderData } = useMediaPage(
    { search: query || undefined, sortBy: "updatedAt", sortOrder: "desc" },
    isSearching ? 30 : 6
  );
  const recentMedia = data?.items;
  const total = data?.total ?? 0;

  const handleEdit = (item: MediaItem) => openForm(item);

  const handleViewDetail = (item: MediaItem) => {
    setDetailMedia(item);
    setShowDetail(true);
  };

  const handleCloseDetail = () => {
    setShowDetail(false);
    setDetailMedia(null);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-row items-center justify-between">
            <CardTitle>
              {!isSearching
                ? "Recent Activity"
                : isPlaceholderData
                  ? "Searching..."
                  : `Search Results (${total})`}
            </CardTitle>
            {!isSearching && total > 6 && (
              <Link
                href="/dashboard/all"
                className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
              >
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search titles, description or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={200}
              className="pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {recentMedia && recentMedia.length > 0 ? (
            <div
              className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${
                isPlaceholderData ? "opacity-60" : ""
              }`}
              aria-busy={isPlaceholderData}
            >
              {recentMedia.map((item) => (
                <MediaCard key={item.id} media={item} onEdit={handleEdit} onViewDetail={handleViewDetail} />
              ))}
              {isSearching && !isPlaceholderData && total > recentMedia.length && (
                <p className="col-span-full text-center text-sm text-muted-foreground">
                  Showing {recentMedia.length} of {total} matches. Try a more specific keyword.
                </p>
              )}
            </div>
          ) : isSearching ? (
            <div className="py-8 text-center text-muted-foreground">
              <p>No entries match &quot;{query}&quot;</p>
              <p className="text-sm">Try a different keyword</p>
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <p>No recent activity</p>
              <p className="text-sm">Add your first entry to start tracking!</p>
            </div>
          )}
        </CardContent>
      </Card>

      <MediaForm
        open={showForm}
        onOpenChange={handleCloseForm}
        editMedia={editMedia}
        draftHost="recent-activity"
      />

      <MediaDetailDialog
        media={detailMedia}
        open={showDetail}
        onOpenChange={handleCloseDetail}
        onEdit={handleEdit}
      />
    </>
  );
}
