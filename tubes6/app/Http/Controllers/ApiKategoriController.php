<?php

namespace App\Http\Controllers;

use App\Http\Requests\ApiKategoriRequest;
use Illuminate\Http\JsonResponse;
use Modules\Kategori\Models\Kategori;

class ApiKategoriController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Kategori::query()->orderBy('nama_kategori')->get(),
        ]);
    }

    public function show(Kategori $kategori): JsonResponse
    {
        return response()->json(['data' => $kategori]);
    }

    public function store(ApiKategoriRequest $request): JsonResponse
    {
        $kategori = Kategori::create($request->validated());

        return response()->json([
            'message' => 'Kategori berhasil ditambahkan.',
            'data' => $kategori,
        ], 201);
    }

    public function update(ApiKategoriRequest $request, Kategori $kategori): JsonResponse
    {
        $kategori->update($request->validated());

        return response()->json([
            'message' => 'Kategori berhasil diperbarui.',
            'data' => $kategori,
        ]);
    }

    public function destroy(Kategori $kategori): JsonResponse
    {
        if (! $this->requestUserIsPetugas()) {
            abort(403, 'Hanya petugas yang dapat menghapus kategori.');
        }
        if ($kategori->reservasis()->exists()) {
            return response()->json([
                'message' => 'Kategori masih digunakan oleh reservasi.',
            ], 422);
        }

        $kategori->delete();

        return response()->json(['message' => 'Kategori berhasil dihapus.']);
    }

    private function requestUserIsPetugas(): bool
    {
        return request()->user()?->isPetugas() === true;
    }
}
