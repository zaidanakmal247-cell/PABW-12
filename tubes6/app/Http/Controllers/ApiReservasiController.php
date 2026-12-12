<?php

namespace App\Http\Controllers;

use App\Http\Requests\ApiReservasiRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Modules\Reservasi\Models\Reservasi;

class ApiReservasiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Reservasi::query()->with(['kategori', 'user'])->latest();
        if (! $request->user()->isPetugas()) {
            $query->where('user_id', $request->user()->id);
        }

        return response()->json(['data' => $query->get()]);
    }

    public function show(Request $request, Reservasi $reservasi): JsonResponse
    {
        $this->authorizeOwnerOrPetugas($request, $reservasi);

        return response()->json(['data' => $reservasi->load(['kategori', 'user'])]);
    }

    public function store(ApiReservasiRequest $request): JsonResponse
    {
        $data = $request->validated();
        $file = $request->file('file_stnk');
        unset($data['file_stnk']);

        $reservasi = Reservasi::create([
            ...$data,
            'user_id' => $request->user()->id,
            'status' => 'pending',
        ]);
        if ($file) {
            $reservasi->file_stnk = $this->storeFile($file);
            $reservasi->save();
        }

        return response()->json([
            'message' => 'Reservasi berhasil ditambahkan.',
            'data' => $reservasi->load(['kategori', 'user']),
        ], 201);
    }

    public function update(ApiReservasiRequest $request, Reservasi $reservasi): JsonResponse
    {
        $data = $request->validated();

        if ($request->user()->isPetugas()) {
            $reservasi->update($data);
        } else {
            $this->authorizeOwner($request, $reservasi);
            $file = $request->file('file_stnk');
            unset($data['file_stnk']);
            $oldFile = $reservasi->file_stnk;

            if ($file) {
                $data['file_stnk'] = $this->storeFile($file);
            }
            $reservasi->update($data);

            if ($file && $oldFile) {
                Storage::disk('local')->delete($oldFile);
            }
        }

        return response()->json([
            'message' => 'Reservasi berhasil diperbarui.',
            'data' => $reservasi->refresh()->load(['kategori', 'user']),
        ]);
    }

    public function destroy(Request $request, Reservasi $reservasi): JsonResponse
    {
        $this->authorizeOwner($request, $reservasi);
        $oldFile = $reservasi->file_stnk;
        $reservasi->delete();

        if ($oldFile) {
            Storage::disk('local')->delete($oldFile);
            Storage::disk('public')->delete($oldFile);
        }

        return response()->json(['message' => 'Reservasi berhasil dihapus.']);
    }

    public function stnk(Request $request, Reservasi $reservasi)
    {
        $this->authorizeOwnerOrPetugas($request, $reservasi);
        abort_if(! $reservasi->file_stnk, 404, 'File STNK tidak tersedia.');

        if (! Storage::disk('local')->exists($reservasi->file_stnk)) {
            abort(404, 'File STNK tidak ditemukan.');
        }

        return Storage::disk('local')->response(
            $reservasi->file_stnk,
            null,
            ['X-Content-Type-Options' => 'nosniff']
        );
    }

    private function storeFile(UploadedFile $file): string
    {
        $path = $file->storeAs(
            'reservasi/stnk',
            Str::uuid().'.'.$file->extension(),
            'local'
        );

        if (! $path) {
            throw new \RuntimeException('File STNK gagal disimpan.');
        }

        return $path;
    }

    private function authorizeOwner(Request $request, Reservasi $reservasi): void
    {
        abort_unless(
            $reservasi->user_id === $request->user()->id,
            403,
            'Anda tidak memiliki akses ke reservasi ini.'
        );
    }

    private function authorizeOwnerOrPetugas(Request $request, Reservasi $reservasi): void
    {
        if (! $request->user()->isPetugas()) {
            $this->authorizeOwner($request, $reservasi);
        }
    }
}
