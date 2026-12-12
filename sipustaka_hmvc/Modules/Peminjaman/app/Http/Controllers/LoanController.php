<?php

namespace Modules\Peminjaman\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Peminjaman\Http\Requests\SaveLoanRequest;
use Modules\Peminjaman\Models\Loan;

class LoanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $loans = Loan::query()
            ->with('book')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get();

        return response()->json(['data' => $loans]);
    }

    public function show(Request $request, Loan $loan): JsonResponse
    {
        $this->authorizeOwner($request, $loan);

        return response()->json(['data' => $loan->load('book')]);
    }

    public function store(SaveLoanRequest $request): JsonResponse
    {
        $loan = Loan::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        return response()->json(['message' => 'Peminjaman berhasil ditambahkan.', 'data' => $loan], 201);
    }

    public function update(SaveLoanRequest $request, Loan $loan): JsonResponse
    {
        $this->authorizeOwner($request, $loan);
        $loan->update($request->validated());

        return response()->json(['message' => 'Peminjaman berhasil diperbarui.', 'data' => $loan->refresh()]);
    }

    public function destroy(Request $request, Loan $loan): JsonResponse
    {
        $this->authorizeOwner($request, $loan);
        $loan->delete();

        return response()->json(['message' => 'Peminjaman berhasil dihapus.']);
    }

    private function authorizeOwner(Request $request, Loan $loan): void
    {
        abort_unless($loan->user_id === $request->user()->id, 403, 'Anda tidak memiliki akses ke peminjaman ini.');
    }
}
