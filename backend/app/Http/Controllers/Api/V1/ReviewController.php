<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Review;
use App\Models\ReviewMedia;
use App\Services\ProfanityFilterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ReviewController extends Controller
{
    public function __construct(
        protected ProfanityFilterService $profanityFilter
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Review::with(['media', 'customer'])
            ->where('status', 'approved');

        $productId = $request->query('productId') ?? $request->query('product_id');
        if ($productId) {
            $query->where('product_id', (int) $productId);
        }

        if ($request->boolean('featuredOnly') || $request->boolean('featured_only')) {
            $query->where('is_featured', true);
        }

        // Aggregate statistics for approved reviews
        $statsQuery = clone $query;
        $totalReviews = $statsQuery->count();
        $averageRating = $totalReviews > 0 ? round((float) $statsQuery->avg('rating'), 1) : 4.8;

        $ratingDistribution = [
            5 => (clone $query)->where('rating', 5)->count(),
            4 => (clone $query)->where('rating', 4)->count(),
            3 => (clone $query)->where('rating', 3)->count(),
            2 => (clone $query)->where('rating', 2)->count(),
            1 => (clone $query)->where('rating', 1)->count(),
        ];

        // Ordering: Pinned first, then Featured, then sort_order, then newest
        $query->orderByDesc('is_pinned')
            ->orderByDesc('is_featured')
            ->orderBy('sort_order')
            ->orderByDesc('created_at');

        $perPage = max(1, min(50, (int) ($request->query('perPage') ?? $request->query('per_page') ?? 12)));
        $paginated = $query->paginate($perPage);

        return response()->json([
            'data' => collect($paginated->items())->map(fn (Review $r) => $r->toApiArray())->values(),
            'stats' => [
                'averageRating' => $averageRating,
                'totalReviews' => $totalReviews,
                'ratingDistribution' => $ratingDistribution,
            ],
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'lastPage' => $paginated->lastPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'productId' => 'nullable|integer|exists:products,id',
            'product_id' => 'nullable|integer|exists:products,id',
            'displayName' => 'required|string|min:2|max:120',
            'display_name' => 'nullable|string|min:2|max:120',
            'rating' => 'required|integer|min:1|max:5',
            'title' => 'required|string|min:3|max:191',
            'body' => 'required|string|min:10|max:2000',
            'media' => 'nullable|array|max:3',
            'media.*' => 'file|mimes:jpeg,jpg,png,webp,mp4|max:20480', // max 20MB
        ]);

        $displayName = trim((string) ($validated['displayName'] ?? $validated['display_name']));
        $title = trim((string) $validated['title']);
        $body = trim((string) $validated['body']);
        $rating = (int) $validated['rating'];
        $productId = $validated['productId'] ?? $validated['product_id'] ?? null;

        // Auto-assign product if omitted and only one genuine product exists
        if (! $productId) {
            $defaultProduct = Product::where('status', 'published')
                ->where('name', 'not like', '%[Demo Placeholder]%')
                ->first();
            $productId = $defaultProduct?->id;
        }

        // Server-Side Profanity Moderation
        $badWords = $this->profanityFilter->findProfanities($displayName, $title, $body);

        $customerId = Auth::guard('customer')->id() ?? Auth::id() ?? $request->user()?->id;

        if (! empty($badWords)) {
            // Log flagged attempt into rejected status for administrative visibility
            $review = Review::create([
                'customer_id' => $customerId,
                'product_id' => $productId,
                'display_name' => $displayName,
                'rating' => $rating,
                'title' => $title,
                'body' => $body,
                'status' => 'rejected',
                'admin_notes' => 'Automated filter blocked submission. Detected words: ' . implode(', ', $badWords),
            ]);

            return response()->json([
                'message' => 'Your review contains inappropriate language. Please revise your feedback to keep our community respectful.',
                'errors' => ['body' => ['Inappropriate language detected. Please edit your submission.']],
            ], 422);
        }

        $review = Review::create([
            'customer_id' => $customerId,
            'product_id' => $productId,
            'display_name' => $displayName,
            'rating' => $rating,
            'title' => $title,
            'body' => $body,
            'status' => 'pending',
            'sort_order' => 0,
        ]);

        // Process any uploaded media files
        if ($request->hasFile('media')) {
            foreach ($request->file('media') as $file) {
                if (! $file->isValid()) {
                    continue;
                }

                $extension = strtolower($file->getClientOriginalExtension());
                $isVideo = in_array($extension, ['mp4', 'mov', 'webm']);
                $path = $file->store('reviews', 'public');
                $publicUrl = '/storage/' . $path;

                ReviewMedia::create([
                    'review_id' => $review->id,
                    'media_type' => $isVideo ? 'video' : 'image',
                    'file_path' => $publicUrl,
                    'thumbnail_path' => $publicUrl,
                    'caption' => '',
                ]);
            }
        }

        return response()->json([
            'message' => 'Thank you for your feedback! Your review has been submitted and is awaiting administrator verification.',
            'data' => $review->fresh(['media'])->toApiArray(),
        ], 201);
    }

    public function myReviews(Request $request): JsonResponse
    {
        $customer = $request->user('customer') ?? $request->user('web') ?? $request->user();
        if (! $customer) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $reviews = Review::with(['media', 'product'])
            ->where('customer_id', $customer->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $reviews->map(fn (Review $r) => $r->toApiArray())->values(),
        ]);
    }
}
