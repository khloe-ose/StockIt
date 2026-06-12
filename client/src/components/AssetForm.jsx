import { Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Alert from './Alert.jsx';
import LoadingState from './LoadingState.jsx';
import { api, getApiError } from '../services/api.js';

const emptyAsset = {
  asset_name: '',
  asset_tag: '',
  category_id: '',
  location_id: '',
  description: '',
  quantity: 1,
  status: 'Available',
  asset_condition: 'Good',
};

export default function AssetForm({ assetId }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyAsset);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(Boolean(assetId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const requests = [api.get('/categories'), api.get('/locations')];

        if (assetId) {
          requests.push(api.get(`/assets/${assetId}`));
        }

        const [categoryResponse, locationResponse, assetResponse] = await Promise.all(requests);
        setCategories(categoryResponse.data);
        setLocations(locationResponse.data);

        if (assetResponse) {
          const asset = assetResponse.data;
          setForm({
            asset_name: asset.asset_name || '',
            asset_tag: asset.asset_tag || '',
            category_id: asset.category_id || '',
            location_id: asset.location_id || '',
            description: asset.description || '',
            quantity: asset.quantity ?? 1,
            status: asset.status || 'Available',
            asset_condition: asset.asset_condition || 'Good',
          });
        }
      } catch (requestError) {
        setError(getApiError(requestError));
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [assetId]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: name === 'quantity' ? Number(value) : value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.asset_name.trim() || !form.asset_tag.trim() || !form.category_id || !form.location_id) {
      setError('Asset name, asset tag, category, and location are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        location_id: Number(form.location_id),
        quantity: Number(form.quantity),
      };

      const { data } = assetId ? await api.put(`/assets/${assetId}`, payload) : await api.post('/assets', payload);
      navigate(`/assets/${data.id}`);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading asset form..." />;
  }

  return (
    <form className="space-y-6" onSubmit={submit}>
      <Alert type="error" message={error} onClose={() => setError('')} />

      <section className="surface p-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="form-label">Asset name</span>
            <input className="form-input" name="asset_name" value={form.asset_name} onChange={updateField} placeholder="Dell Latitude 5440" required />
          </label>
          <label className="block space-y-1.5">
            <span className="form-label">Asset tag/code</span>
            <input className="form-input" name="asset_tag" value={form.asset_tag} onChange={updateField} placeholder="STK-LAP-0001" required />
          </label>
          <label className="block space-y-1.5">
            <span className="form-label">Category</span>
            <select className="form-input" name="category_id" value={form.category_id} onChange={updateField} required>
              <option value="">Choose category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="form-label">Location</span>
            <select className="form-input" name="location_id" value={form.location_id} onChange={updateField} required>
              <option value="">Choose location</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="form-label">Quantity</span>
            <input className="form-input" type="number" min="0" name="quantity" value={form.quantity} onChange={updateField} required />
          </label>
          <label className="block space-y-1.5">
            <span className="form-label">Status</span>
            <select className="form-input" name="status" value={form.status} onChange={updateField} required>
              <option value="Available">Available</option>
              <option value="Borrowed">Borrowed</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="Retired">Retired</option>
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="form-label">Condition</span>
            <select className="form-input" name="asset_condition" value={form.asset_condition} onChange={updateField} required>
              <option value="New">New</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Damaged">Damaged</option>
            </select>
          </label>
          <label className="block space-y-1.5 lg:col-span-2">
            <span className="form-label">Description</span>
            <textarea
              className="form-input min-h-28"
              name="description"
              value={form.description}
              onChange={updateField}
              placeholder="Condition notes, kit inclusions, serial number references, or handling instructions"
            />
          </label>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={() => navigate('/assets')} disabled={saving}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save asset'}
        </button>
      </div>
    </form>
  );
}
