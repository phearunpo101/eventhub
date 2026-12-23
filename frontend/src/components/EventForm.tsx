import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { eventService } from '../services/eventService';
import { EVENT_CATEGORIES, type EventPayload, type EventStatus } from '../types';

interface EventFormProps {
  initialValues?: Partial<EventPayload>;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (payload: EventPayload) => Promise<void>;
}

function getTodayDateString(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function EventForm({
  initialValues,
  submitLabel,
  submitting,
  onSubmit,
}: EventFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [category, setCategory] = useState<string>(initialValues?.category ?? EVENT_CATEGORIES[0]);
  const [location, setLocation] = useState(initialValues?.location ?? '');
  const [date, setDate] = useState(initialValues?.date ?? getTodayDateString());
  const [startTime, setStartTime] = useState(initialValues?.start_time?.slice(0, 5) ?? '10:00');
  const [endTime, setEndTime] = useState(initialValues?.end_time?.slice(0, 5) ?? '12:00');
  const [capacity, setCapacity] = useState(String(initialValues?.capacity ?? 50));
  const [price, setPrice] = useState(String(initialValues?.price ?? 0));
  const [imageUrl, setImageUrl] = useState(initialValues?.image_url ?? '');
  const [status, setStatus] = useState<EventStatus>(initialValues?.status ?? 'published');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setValidationError(null);
    setUploadingImage(true);
    try {
      const uploadedUrl = await eventService.uploadBanner(file);
      setImageUrl(uploadedUrl);
    } catch (err) {
      setValidationError(getErrorMessage(err, 'Failed to upload banner image.'));
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const parsedCapacity = Number(capacity);
    const parsedPrice = Number(price);

    if (title.trim().length < 3) {
      setValidationError('Event title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setValidationError('Description must be at least 10 characters.');
      return;
    }
    if (date < getTodayDateString()) {
      setValidationError('Event date cannot be in the past.');
      return;
    }
    if (endTime <= startTime) {
      setValidationError('End time must be after start time.');
      return;
    }
    if (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0) {
      setValidationError('Maximum capacity must be a positive whole number.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setValidationError('Ticket price cannot be negative.');
      return;
    }
    if (
      imageUrl.trim() &&
      !(imageUrl.trim().startsWith('http://') || imageUrl.trim().startsWith('https://'))
    ) {
      setValidationError('Banner image URL must start with http:// or https://.');
      return;
    }

    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      category,
      location: location.trim(),
      date,
      start_time: `${startTime}:00`,
      end_time: `${endTime}:00`,
      capacity: parsedCapacity,
      price: parsedPrice,
      image_url: imageUrl.trim() || null,
      status,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {validationError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
          {validationError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="event-title" className="mb-1.5 block text-sm font-medium">
            Event Title *
          </label>
          <input
            id="event-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Full-Stack Engineering Summit"
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="event-category" className="mb-1.5 block text-sm font-medium">
            Category *
          </label>
          <select
            id="event-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field"
          >
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="event-location" className="mb-1.5 block text-sm font-medium">
            Location *
          </label>
          <input
            id="event-location"
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g., San Francisco, CA or Online"
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="event-date" className="mb-1.5 block text-sm font-medium">
            Date *
          </label>
          <input
            id="event-date"
            type="date"
            required
            min={getTodayDateString()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="event-start" className="mb-1.5 block text-sm font-medium">
              Start Time *
            </label>
            <input
              id="event-start"
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="event-end" className="mb-1.5 block text-sm font-medium">
              End Time *
            </label>
            <input
              id="event-end"
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label htmlFor="event-capacity" className="mb-1.5 block text-sm font-medium">
            Maximum Capacity *
          </label>
          <input
            id="event-capacity"
            type="number"
            min={1}
            required
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="event-price" className="mb-1.5 block text-sm font-medium">
            Ticket Price (USD) *
          </label>
          <input
            id="event-price"
            type="number"
            min={0}
            step="0.01"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="input-field"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="event-status" className="mb-1.5 block text-sm font-medium">
            Publication Status *
          </label>
          <select
            id="event-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as EventStatus)}
            className="input-field"
          >
            <option value="published">Published (visible &amp; bookable)</option>
            <option value="draft">Draft (hidden from public listing)</option>
            <option value="cancelled">Cancelled (booking disabled)</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="event-image" className="block text-sm font-medium">
              Banner Image URL or Upload (optional)
            </label>
            <label className="btn-secondary cursor-pointer py-1.5 text-xs">
              <Upload className="h-3.5 w-3.5" />
              {uploadingImage ? 'Uploading...' : 'Upload Image'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={uploadingImage}
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>
          <input
            id="event-image"
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://images.unsplash.com/... or upload a file"
            className="input-field"
          />
          {imageUrl.trim().startsWith('http') && (
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <img
                src={imageUrl.trim()}
                alt="Banner preview"
                className="h-40 w-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="event-description" className="mb-1.5 block text-sm font-medium">
            Description *
          </label>
          <textarea
            id="event-description"
            rows={5}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what attendees can expect, schedule highlights, speakers, etc."
            className="input-field resize-y"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
        <button type="submit" disabled={submitting} className="btn-primary px-6">
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
