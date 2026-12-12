<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ApiReservasiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        if ($this->user()?->isPetugas()) {
            return [
                'status' => ['required', Rule::in(['pending', 'disetujui', 'selesai'])],
                'denda_nominal' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
                'denda_keterangan' => ['nullable', 'string', 'max:2000'],
            ];
        }

        return [
            'kategori_id' => ['required', 'integer', 'exists:kategori,id'],
            'nama_pengguna' => ['required', 'string', 'max:255'],
            'nomor_plat' => ['required', 'string', 'max:20'],
            'tanggal_reservasi' => ['required', 'date'],
            'durasi_jam' => ['required', 'integer', 'min:1', 'max:24'],
            'file_stnk' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:4096'],
        ];
    }
}
