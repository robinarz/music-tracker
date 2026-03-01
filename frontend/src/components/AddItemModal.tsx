import { useState } from 'react';
import { useCreateItem } from '../hooks/useItems';
import { useDiscogsSearch, useRakutenSearch } from '../hooks/useSearch';
import type { CreateItemInput, ItemFormat } from '../types';

interface AddItemModalProps {
  onClose: () => void;
}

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

export function AddItemModal({ onClose }: AddItemModalProps) {
  const [searchSource, setSearchSource] = useState<'discogs' | 'rakuten'>('discogs');
  const [searchQuery, setSearchQuery] = useState('');
  const [shouldSearch, setShouldSearch] = useState(false);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState<Partial<CreateItemInput>>({
    format: 'vinyl',
    status: 'wishlist',
    currency: 'EUR',
    country: '',
  });

  const createItem = useCreateItem();
  const discogsSearch = useDiscogsSearch(searchQuery, shouldSearch && searchSource === 'discogs');
  const rakutenSearch = useRakutenSearch(searchQuery, shouldSearch && searchSource === 'rakuten');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShouldSearch(true);
    }
  };

  const handleDiscogsSelect = (result: any) => {
    const countryMap: Record<string, string> = {
      'US': 'US', 'UK': 'GB', 'Germany': 'DE', 'France': 'FR', 
      'Japan': 'JP', 'Italy': 'IT', 'Spain': 'ES', 'Netherlands': 'NL',
      'Canada': 'CA', 'Australia': 'AU', 'Belgium': 'BE', 'Sweden': 'SE'
    };
    
    setFormData({
      ...formData,
      title: result.title,
      artist: result.artist,
      external_id: result.id.toString(),
      source: 'discogs',
      label: result.label?.[0],
      catalog_number: result.catalog_number,
      images: result.cover_image ? [result.cover_image] : undefined,
      url: `https://www.discogs.com/release/${result.id}`,
      country: result.country ? countryMap[result.country] || '' : '',
      currency: 'EUR',
    });
    setShowForm(true);
  };

  const handleRakutenSelect = (result: any) => {
    setFormData({
      ...formData,
      title: result.itemName,
      artist: result.shopName || 'Unknown Artist',
      external_id: result.itemCode,
      source: 'rakuten',
      current_price: result.itemPrice,
      currency: 'JPY',
      country: 'JP',
      images: result.mediumImageUrls?.map((img: any) => img.imageUrl),
      url: result.itemUrl,
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.artist || !formData.url || !formData.source) {
      alert('Please fill in all required fields');
      return;
    }

    const finalData = { ...formData };
    
    if (formData.source === 'discogs' && formData.url) {
      finalData.url = transformDiscogsUrl(formData.url, {
        country: formData.country,
        currency: formData.currency,
        format: formData.format === 'vinyl' ? 'Vinyl' : formData.format === 'cd' ? 'CD' : undefined,
        condition: formData.condition,
      });
    }

    createItem.mutate(finalData as CreateItemInput, {
      onSuccess: () => {
        onClose();
      },
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add New Item</h2>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
            >
              &times;
            </button>
          </div>

          {!showForm ? (
            <>
              <div className="mb-4">
                <div className="flex gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => setSearchSource('discogs')}
                    className={`flex-1 px-4 py-2 rounded ${
                      searchSource === 'discogs'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                    }`}
                  >
                    Search Discogs
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchSource('rakuten')}
                    className={`flex-1 px-4 py-2 rounded ${
                      searchSource === 'rakuten'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                    }`}
                  >
                    Search Rakuten
                  </button>
                </div>

                <form onSubmit={handleSearch} className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search for vinyl or CD..."
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
                  >
                    Search
                  </button>
                </form>
              </div>

              {searchSource === 'discogs' && discogsSearch.data && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {discogsSearch.data.map((result) => (
                    <div
                      key={result.id}
                      className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 cursor-pointer hover:border-blue-500 dark:hover:border-blue-400 bg-white dark:bg-gray-700"
                      onClick={() => handleDiscogsSelect(result)}
                    >
                      <div className="flex gap-4">
                        {result.thumb && (
                          <img src={result.thumb} alt={result.title} className="w-20 h-20 object-cover rounded" />
                        )}
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">{result.title}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{result.artist}</p>
                          {result.year && <p className="text-xs text-gray-500 dark:text-gray-400">{result.year}</p>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {searchSource === 'rakuten' && rakutenSearch.data && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {rakutenSearch.data.map((result) => (
                    <div
                      key={result.itemCode}
                      className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 cursor-pointer hover:border-blue-500 dark:hover:border-blue-400 bg-white dark:bg-gray-700"
                      onClick={() => handleRakutenSelect(result)}
                    >
                      <div className="flex gap-4">
                        {result.mediumImageUrls?.[0] && (
                          <img
                            src={result.mediumImageUrls[0].imageUrl}
                            alt={result.itemName}
                            className="w-20 h-20 object-cover rounded"
                          />
                        )}
                        <div>
                          <h3 className="font-semibold line-clamp-2 text-gray-900 dark:text-white">{result.itemName}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{result.shopName}</p>
                          <p className="text-lg font-bold text-gray-900 dark:text-white">{result.itemPrice} JPY</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-4 w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Or Add Manually
              </button>
            </>
          ) : (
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
                    Source *
                  </label>
                  <select
                    value={formData.source || 'discogs'}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value as 'discogs' | 'rakuten' })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                  >
                    <option value="discogs">Discogs</option>
                    <option value="rakuten">Rakuten</option>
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
                    onChange={(e) => {
                      const newCountry = e.target.value;
                      const updatedData = { ...formData, country: newCountry };
                      
                      if (formData.source === 'discogs' && formData.url) {
                        updatedData.url = transformDiscogsUrl(formData.url, {
                          country: newCountry,
                          currency: formData.currency,
                          format: formData.format === 'vinyl' ? 'Vinyl' : formData.format === 'cd' ? 'CD' : undefined,
                          condition: formData.condition,
                        });
                      }
                      
                      setFormData(updatedData);
                    }}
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
                  {formData.source === 'discogs' && (formData.country || formData.currency || formData.format || formData.condition) && (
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
                    onChange={(e) => setFormData({ ...formData, label: e.target.value })}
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
                    onChange={(e) => setFormData({ ...formData, catalog_number: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg"
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
                  disabled={createItem.isPending}
                >
                  {createItem.isPending ? 'Adding...' : 'Add Item'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
