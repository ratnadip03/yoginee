<?php

use App\Http\Controllers\Web\GoogleAuthController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'app' => 'Yoginee Healthcare API',
        'version' => 'v1',
        'status' => 'ok',
    ]);
});

// Google OAuth Authorization-Code Flow (stateful session verification enabled)
Route::middleware('throttle:20,1')->group(function (): void {
    Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirect'])->name('oauth.google.redirect');
    Route::get('/auth/google/callback', [GoogleAuthController::class, 'callback'])->name('oauth.google.callback');
});
