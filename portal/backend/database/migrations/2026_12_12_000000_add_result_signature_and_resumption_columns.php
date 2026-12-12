<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddResultSignatureAndResumptionColumns extends Migration
{
    /**
     * Signatures on results, the Head/Principal flag on staff and the
     * next resumption date on sessions and results.
     *
     * @return void
     */
    public function up()
    {
        // STAFF: ONE STAFF MEMBER CAN BE MARKED AS HEAD/PRINCIPAL
        if (Schema::hasTable('teacher') && !Schema::hasColumn('teacher', 'is_principal')) {
            Schema::table('teacher', function (Blueprint $table) {
                $table->boolean('is_principal')->default(false);
            });
        }

        // SESSION: NEXT RESUMPTION DATE, SET BY ADMIN
        if (Schema::hasTable('session') && !Schema::hasColumn('session', 'next_resumption_date')) {
            Schema::table('session', function (Blueprint $table) {
                $table->date('next_resumption_date')->nullable();
            });
        }

        if (!Schema::hasTable('student_result_comment')) {
            return;
        }

        // class_position IS ALSO ADDED LAZILY BY AdminService::updateStudentPosition
        if (!Schema::hasColumn('student_result_comment', 'class_position')) {
            Schema::table('student_result_comment', function (Blueprint $table) {
                $table->string('class_position')->after('principal_comment')->default('-');
            });
        }

        if (!Schema::hasColumn('student_result_comment', 'teacher_signature')) {
            Schema::table('student_result_comment', function (Blueprint $table) {
                $table->mediumText('teacher_signature')->nullable()->after('class_teacher_comment');
            });
        }

        if (!Schema::hasColumn('student_result_comment', 'principal_signature')) {
            Schema::table('student_result_comment', function (Blueprint $table) {
                $table->mediumText('principal_signature')->nullable()->after('principal_comment');
            });
        }

        if (!Schema::hasColumn('student_result_comment', 'next_resumption_date')) {
            Schema::table('student_result_comment', function (Blueprint $table) {
                $table->date('next_resumption_date')->nullable()->after('class_position');
            });
        }
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        foreach (['teacher_signature', 'principal_signature', 'next_resumption_date'] as $column) {
            if (Schema::hasColumn('student_result_comment', $column)) {
                Schema::table('student_result_comment', function (Blueprint $table) use ($column) {
                    $table->dropColumn($column);
                });
            }
        }

        if (Schema::hasColumn('session', 'next_resumption_date')) {
            Schema::table('session', function (Blueprint $table) {
                $table->dropColumn('next_resumption_date');
            });
        }

        if (Schema::hasColumn('teacher', 'is_principal')) {
            Schema::table('teacher', function (Blueprint $table) {
                $table->dropColumn('is_principal');
            });
        }
    }
}
