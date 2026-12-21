import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { Services } from '../../app/services';
import type { LegalDocument, LegalDocumentKind } from './legal.types';

interface LegalState {
  documents: Partial<Record<LegalDocumentKind, LegalDocument>>;
  failed: Partial<Record<LegalDocumentKind, boolean>>;
}

const initialState: LegalState = { documents: {}, failed: {} };

export const loadLegalDocument = createAsyncThunk<LegalDocument, LegalDocumentKind, { extra: Services }>(
  'legal/loadDocument',
  (kind, { extra }) => extra.legal.getCurrent(kind),
);

const legalSlice = createSlice({
  name: 'legal',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadLegalDocument.pending, (state, action) => {
        state.failed[action.meta.arg] = false;
      })
      .addCase(loadLegalDocument.fulfilled, (state, action) => {
        state.documents[action.meta.arg] = action.payload;
      })
      .addCase(loadLegalDocument.rejected, (state, action) => {
        state.failed[action.meta.arg] = true;
      });
  },
});

export const legalReducer = legalSlice.reducer;
