export interface Country {
  id: string;
  nameAr: string;
  nameEn: string;
  /** The mobile country code, e.g. "+966"; null for a territory with none (FR-6). */
  callingCode: string | null;
  hasRegions: boolean;
}

export interface Place {
  id: string;
  nameAr: string;
  nameEn: string;
}
