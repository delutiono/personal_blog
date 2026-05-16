export type ContentStatus = "draft" | "published";

export type PostType = "journal" | "note";

export interface CmsPost {
  id: string;
  type: PostType;
  title: string;
  slug: string;
  summary: string;
  bodyMarkdown: string;
  tags: string[];
  coverImagePath: string | null;
  status: ContentStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CmsGallery {
  id: string;
  title: string;
  slug: string;
  summary: string;
  location: string;
  date: string;
  tags: string[];
  coverPhotoId: string | null;
  coverImagePath: string | null;
  status: ContentStatus;
  sortOrder: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CmsPhoto {
  id: string;
  galleryId: string;
  title: string;
  caption: string;
  alt: string;
  originalPath: string | null;
  displayPath: string;
  thumbnailPath: string;
  capturedAt: string | null;
  camera: string | null;
  lens: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CmsGalleryWithPhotos {
  gallery: CmsGallery;
  photos: CmsPhoto[];
}
