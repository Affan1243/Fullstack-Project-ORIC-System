import { useState } from 'react';
import { api, apiMessage } from '../../api/client';

export const percent = (score) => `${Math.round(score * 100)}%`;

export function useSuggestions(endpoint, input, allowWithoutAbstract = false) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const key = JSON.stringify(input);

  async function request() {
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post(endpoint, input);
      setResult({ key, records: data.data });
    } catch (error) {
      setResult({ key, error: apiMessage(error, 'Could not load suggestions. Try again.') });
    } finally { setLoading(false); }
  }

  return { loading, request, result: result?.key === key ? result : null,
    available: !!(input.title.trim() && (allowWithoutAbstract || input.abstract?.trim())) };
}
