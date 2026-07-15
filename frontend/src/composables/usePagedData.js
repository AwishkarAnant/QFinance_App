import { ref, watch } from 'vue';

export function usePagedData(fetcher, watchSources = []) {
  const page = ref(0);
  const content = ref([]);
  const totalPages = ref(0);
  const totalElements = ref(0);
  const loading = ref(true);
  const error = ref('');

  function load() {
    loading.value = true;
    error.value = '';
    fetcher(page.value)
      .then((res) => {
        content.value = res?.content ?? [];
        totalPages.value = res?.totalPages ?? 0;
        totalElements.value = res?.totalElements ?? 0;
      })
      .catch((err) => {
        error.value = err.response?.data?.message || 'Failed to load data';
      })
      .finally(() => { loading.value = false; });
  }

  watch([page, ...watchSources], load, { immediate: true });

  return { page, content, totalPages, totalElements, loading, error };
}
