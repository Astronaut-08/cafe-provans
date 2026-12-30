import { baseApi } from '../../api/baseApi'

export const aiSettingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAiSettings: build.query({
      query: (locationId) => `/admin/ai-settings/${locationId}`,
      providesTags: ['AiSettings'],
    }),
    saveAiSettings: build.mutation({
      query: ({ locationId, ...body }) => ({ url: `/admin/ai-settings/${locationId}`, method: 'PUT', body }),
      invalidatesTags: ['AiSettings'],
    }),
  }),
})

export const { useGetAiSettingsQuery, useSaveAiSettingsMutation } = aiSettingsApi
