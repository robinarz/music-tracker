import { useState, useEffect } from 'react';
import { useUpdateItem } from '../hooks/useItems';
import type { Item, UpdateItemInput, ItemFormat } from '../types';

const countryToDiscogsName: Record<string, string> = {
  'AT': 'Austria', 'BE': 'Belgium', 'BG': 'Bulgaria', 'HR': 'Croatia',
  'CY': 'Cyprus', 'CZ': 'Czech Republic', 'DK': 'Denmark', 'EE': 'Estonia',
  'FI': 'Finland', 'FR': 'France', 'DE': 'Germany', 'GR': 'Greece',
  'HU': 'Hungary', 'IE': 'Ireland', 'IT': 'Italy', 'LV': 'Latvia',
  'LT': 'Lithuania', 'LU': 'Luxembourg', 'MT': 'Malta', 'NL': 'Netherlands',
  'PL': 'Poland', 'PT': 'Portugal', 'RO': 'Romania', 'SK': 'Slovakia',
  'SI': 'Slovenia', 'ES': 'Spain', 'SE': 'Sweden', 'GB': 'United Kingdom',
  'CH': 'Switzerland', 'NO': 'Norway', 'US': 'United States', 'CA': 'Canada',
  'JP': 'Japan', 'AU': 'Australia',
};

interface DiscogsUrlParams {
  country?: string;
  currency?: string;
  format?: string;
  condition?: string;
}

function transformDiscogsUrl(url: string, params: DiscogsUrlParams): string {
  if (!url.includes('discogs.com')) {
    return url;
  }

  const releaseIdMatch = url.match(/\/(?:release|master)\/(\d+)/);
  if (!releaseIdMatch) {
    return url;
  }

  const releaseId = releaseIdMatch[1];
  const isMaster = url.includes('/master/');
  const queryParams: string[] = [];

  if (params.country) {
    const countryName = countryToDiscogsName[params.country];
    if (countryName) {
      queryParams.push(`ships_from=${encodeURIComponent(countryName)}`);
    }
  }

  if (params.currency) {
    queryParams.push(`currency=${params.currency}`);
  }

  if (params.format) {
    queryParams.push(`format=${encodeURIComponent(params.format)}`);
  }

  if (params.condition) {
    queryParams.push(`media_condition=${encodeURIComponent(params.condition)}`);
  }

  if (queryParams.length === 0) {
    return url;
  }

  const baseUrl = isMaster 
    ? `https://www.discogs.com/sell/list?master_id=${releaseId}`
    : `https://www.discogs.com/sell/release/${releaseId}`;
  
  return `${baseUrl}?${queryParams.join('&')}`;
}

interface EditItemModalProps {
  item: Item;
  onClose: () => void;
}

export function EditItemModal({ item, onClose }: EditItemModalProps) {
  const [formData, setFormData] = useState<UpdateItemInput>({
    title: item.title,
    artist: item.artist,
    format: item.format,
    condition: item.condition || undefined,
    current_price: item.current_price || undefined,
    currency: item.currency,
    country: item.country || undefined,
    url: item.url,
    images: item.images || undefined,
    label: item.label || undefined,
    catalog_number: item.catalog_number || undefined,
    release_date: item.release_date || undefined,
    status: item.status,
    notes: item.notes || undefined,
  });

  const updateItem = useUpdateItem();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const finalData = { ...formData };
    
    if (item.source === 'discogs' && formData.url) {
      finalData.url = transformDiscogsUrl(formData.url, {
        country: formData.country,
        currency: formData.currency,
        format: formData.format === 'vinyl' ? 'Vinyl' : formData.format === 'cd' ? 'CD' : undefined,
        condition: formData.condition,
      });
    }

    updateItem.mutate({ id: item.id, data: finalData }, {
      onSuccess: () => {
        onClose();
      },
    });
  };

  useEffect(() => {
    if (item.source === 'discogs' && formData.country) {
      const newUrl = transformDiscogsUrl(formData.url || item.url, {
        country: formData.country,
        currency: formData.currency,
        format: formData.format === 'vinyl' ? 'Vinyl' : formData.format === 'cd' ? 'CD' : undefined,
        condition: formData.condition,
      });
      if (newUrl !== formData.url) {
        setFormData(prev => ({ ...prev, url: newUrl }));
      }
    }
  }, [formData.country, formData.currency, formData.format, formData.condition, formData.url, item.source, item.url]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Edit Item</h2>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
            >
              &times;
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Artist *
                </label>
                <input
                  type="text"
                  value={formData.artist || ''}
                  onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Format *
                </label>
                <select
                  value={formData.format || 'vinyl'}
                  onChange={(e) => setFormData({ ...formData, format: e.target.value as ItemFormat })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                >
                  <option value="vinyl">Vinyl</option>
                  <option value="cd">CD</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Condition
                </label>
                <select
                  value={formData.condition || ''}
                  onChange={(e) => setFormData({ ...formData, condition: e.target.value || undefined })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                >
                  <option value="">Any Condition</option>
                  <option value="Mint (M)">Mint (M)</option>
                  <option value="Near Mint (NM or M-)">Near Mint (NM or M-)</option>
                  <option value="Very Good Plus (VG+)">Very Good Plus (VG+)</option>
                  <option value="Very Good (VG)">Very Good (VG)</option>
                  <option value="Good Plus (G+)">Good Plus (G+)</option>
                  <option value="Good (G)">Good (G)</option>
                  <option value="Fair (F)">Fair (F)</option>
                  <option value="Poor (P)">Poor (P)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Status
                </label>
                <select
                  value={formData.status || 'wishlist'}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                >
                  <option value="wishlist">Wishlist</option>
                  <option value="watching">Watching</option>
                  <option value="purchased">Purchased</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.current_price || ''}
                  onChange={(e) => setFormData({ ...formData, current_price: parseFloat(e.target.value) || undefined })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Currency
                </label>
                <select
                  value={formData.currency || 'EUR'}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                >
                  <option value="EUR">EUR (Euro)</option>
                  <option value="USD">USD (US Dollar)</option>
                  <option value="GBP">GBP (British Pound)</option>
                  <option value="CHF">CHF (Swiss Franc)</option>
                  <option value="JPY">JPY (Japanese Yen)</option>
                  <option value="CAD">CAD (Canadian Dollar)</option>
                  <option value="AUD">AUD (Australian Dollar)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Country
                </label>
                <select
                  value={formData.country || ''}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value || undefined })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                >
                  <option value="">Select country...</option>
                  <option value="AT">Austria</option>
                  <option value="BE">Belgium</option>
                  <option value="BG">Bulgaria</option>
                  <option value="HR">Croatia</option>
                  <option value="CY">Cyprus</option>
                  <option value="CZ">Czech Republic</option>
                  <option value="DK">Denmark</option>
                  <option value="EE">Estonia</option>
                  <option value="FI">Finland</option>
                  <option value="FR">France</option>
                  <option value="DE">Germany</option>
                  <option value="GR">Greece</option>
                  <option value="HU">Hungary</option>
                  <option value="IE">Ireland</option>
                  <option value="IT">Italy</option>
                  <option value="LV">Latvia</option>
                  <option value="LT">Lithuania</option>
                  <option value="LU">Luxembourg</option>
                  <option value="MT">Malta</option>
                  <option value="NL">Netherlands</option>
                  <option value="PL">Poland</option>
                  <option value="PT">Portugal</option>
                  <option value="RO">Romania</option>
                  <option value="SK">Slovakia</option>
                  <option value="SI">Slovenia</option>
                  <option value="ES">Spain</option>
                  <option value="SE">Sweden</option>
                  <option value="GB">United Kingdom</option>
                  <option value="CH">Switzerland</option>
                  <option value="NO">Norway</option>
                  <option value="US">United States</option>
                  <option value="CA">Canada</option>
                  <option value="JP">Japan</option>
                  <option value="AU">Australia</option>
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  URL *
                </label>
                <input
                  type="url"
                  value={formData.url || ''}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                  required
                />
                {item.source === 'discogs' && (formData.country || formData.currency || formData.format || formData.condition) && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    URL will be filtered by:
                    {formData.country && ` ${countryToDiscogsName[formData.country]}`}
                    {formData.currency && `, ${formData.currency}`}
                    {formData.format && `, ${formData.format === 'vinyl' ? 'Vinyl' : 'CD'}`}
                    {formData.condition && `, ${formData.condition}`}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Label
                </label>
                <input
                  type="text"
                  value={formData.label || ''}
                  onChange={(e) => setFormData({ ...formData, label: e.target.value || undefined })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Catalog Number
                </label>
                <input
                  type="text"
                  value={formData.catalog_number || ''}
                  onChange={(e) => setFormData({ ...formData, catalog_number: e.target.value || undefined })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Notes
                </label>
                <textarea
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value || undefined })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                  rows={3}
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
                disabled={updateItem.isPending}
              >
                {updateItem.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
