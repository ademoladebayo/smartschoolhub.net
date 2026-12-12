<?php

namespace App\Service;

use App\Model\SessionModel;
use App\Model\StudentModel;
use App\Model\StudentResultCommentModel;
use App\Model\TeacherModel;
use App\Util\Utils;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

// SIGNATURES AND NEXT RESUMPTION DATE ON STUDENT RESULTS
class ResultSignatureService
{
    const MISSING_SIGNATURE = 'Comment upload failed, contact admin to upload your signature.';
    const MISSING_PRINCIPAL = 'Comment upload failed, no Head/Principal has been set. Contact admin.';
    const MISSING_RESUMPTION = 'Comment upload failed, next resumption date has not been set. Contact admin.';
    const MAX_SIGNATURE_KB = 500;

    // STORAGE PATH (RELATIVE TO THE DEFAULT DISK) OF A STAFF SIGNATURE
    public static function signaturePath($school, $teacher_id)
    {
        $school = preg_replace('/[^A-Za-z0-9_-]/', '', $school);
        $teacher_id = preg_replace('/[^A-Za-z0-9_-]/', '', $teacher_id);
        return 'public/fileupload/' . $school . '/staff/signature/' . $teacher_id . '.png';
    }

    // STAFF SIGNATURE AS A data: URI, OR null WHEN NONE IS UPLOADED
    public static function signatureBase64($school, $teacher)
    {
        if (!$teacher) {
            return null;
        }

        $path = self::signaturePath($school, $teacher->teacher_id);
        if (!Storage::exists($path)) {
            return null;
        }

        $contents = Storage::get($path);
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($contents) ?: 'image/png';

        return 'data:' . $mime . ';base64,' . base64_encode($contents);
    }

    public static function principal()
    {
        return TeacherModel::where('is_principal', true)->first();
    }

    public static function currentSession()
    {
        return SessionModel::where('session_status', 'CURRENT')->first();
    }

    // NEXT RESUMPTION DATE SET ON THE SESSION/TERM, OR null
    public static function nextResumptionDate($session, $term)
    {
        return SessionModel::where('session', $session)->where('term', $term)->value('next_resumption_date');
    }

    // ADMIN: UPLOAD OR REPLACE A STAFF SIGNATURE
    public function uploadSignature(Request $request)
    {
        $school = $request->header('school');
        $teacher = TeacherModel::find($request->teacher_id);

        if (!$teacher) {
            return response()->json(['success' => false, 'message' => 'Staff not found.']);
        }

        if (!$request->hasFile('file') || !$request->file('file')->isValid()) {
            return response()->json(['success' => false, 'message' => 'Please select a signature image.']);
        }

        $file = $request->file('file');
        if (!in_array($file->getMimeType(), ['image/png', 'image/jpeg'])) {
            return response()->json(['success' => false, 'message' => 'Signature must be a PNG or JPG image.']);
        }

        if ($file->getSize() > self::MAX_SIGNATURE_KB * 1024) {
            return response()->json(['success' => false, 'message' => 'Signature must be ' . self::MAX_SIGNATURE_KB . 'KB or smaller.']);
        }

        Storage::put(self::signaturePath($school, $teacher->teacher_id), file_get_contents($file->getRealPath()));

        $this->backfillSignatures($school, $teacher);

        return response()->json([
            'success' => true,
            'message' => 'Signature uploaded successfully.',
            'signature' => self::signatureBase64($school, $teacher),
        ]);
    }

    // ADMIN: SHOW A STAFF SIGNATURE
    public function getSignature(Request $request, $teacher_id)
    {
        $teacher = TeacherModel::find($teacher_id);
        return response()->json([
            'success' => true,
            'signature' => self::signatureBase64($request->header('school'), $teacher),
        ]);
    }

    // ADMIN: MARK OR UNMARK A STAFF MEMBER AS HEAD/PRINCIPAL (ONLY ONE AT A TIME)
    public function setPrincipal(Request $request)
    {
        $teacher = TeacherModel::find($request->teacher_id);
        if (!$teacher) {
            return response()->json(['success' => false, 'message' => 'Staff not found.']);
        }

        $makePrincipal = strtoupper((string) $request->is_principal) === 'YES';

        DB::transaction(function () use ($teacher, $makePrincipal) {
            if ($makePrincipal) {
                TeacherModel::where('id', '!=', $teacher->id)->where('is_principal', true)->update(['is_principal' => false]);
            }
            $teacher->is_principal = $makePrincipal;
            $teacher->save();
        });

        if ($makePrincipal) {
            $this->backfillSignatures($request->header('school'), $teacher);
        }

        return response()->json([
            'success' => true,
            'message' => $makePrincipal ? 'Staff set as Head/Principal.' : 'Staff is no longer Head/Principal.',
        ]);
    }

    // FILL MISSING SIGNATURES ON CURRENT-TERM RESULTS THAT ALREADY HAVE A COMMENT
    public function backfillSignatures($school, $teacher)
    {
        $current = self::currentSession();
        $signature = self::signatureBase64($school, $teacher);

        if (!$current || !$signature) {
            return;
        }

        $currentTerm = StudentResultCommentModel::where('session', $current->session)->where('term', $current->term);

        // CLASS TEACHER: STUDENTS IN THE TEACHER'S ASSIGNED CLASS
        if ($teacher->assigned_class && $teacher->assigned_class != '-') {
            $student_ids = StudentModel::where('class', $teacher->assigned_class)->pluck('id');

            (clone $currentTerm)
                ->whereIn('student_id', $student_ids)
                ->whereNull('teacher_signature')
                ->whereNotIn('class_teacher_comment', ['', '-'])
                ->update(['teacher_signature' => $signature]);
        }

        // HEAD/PRINCIPAL: EVERY STUDENT
        if ($teacher->is_principal) {
            (clone $currentTerm)
                ->whereNull('principal_signature')
                ->whereNotIn('principal_comment', ['', '-'])
                ->update(['principal_signature' => $signature]);
        }
    }

    // FILL THE DATE ON CURRENT-TERM RESULTS THAT ALREADY HAVE A TEACHER COMMENT
    public static function backfillResumptionDate($session)
    {
        if (!$session || $session->session_status != 'CURRENT' || !$session->next_resumption_date) {
            return;
        }

        StudentResultCommentModel::where('session', $session->session)
            ->where('term', $session->term)
            ->whereNotIn('class_teacher_comment', ['', '-'])
            ->update(['next_resumption_date' => $session->next_resumption_date]);
    }

    // SIGNATURE AND RESUMPTION DATE TO SAVE WITH A CLASS TEACHER COMMENT, OR AN ERROR MESSAGE
    public static function teacherCommentExtras($school, $teacher_id, $session, $term)
    {
        $extras = [];

        $signature = self::signatureBase64($school, TeacherModel::find($teacher_id));
        if ($signature) {
            $extras['teacher_signature'] = $signature;
        } else if (Utils::isSettingEnabled('ALLOW_RESULT_SIGNATURE', 'NO')) {
            return ['error' => self::MISSING_SIGNATURE];
        }

        //$date = self::nextResumptionDate($session, $term);
        $date = self::nextResumptionDate($session, "SECOND TERM");
        if ($date) {
            $extras['next_resumption_date'] = $date;
        } else if (Utils::isSettingEnabled('SHOW_NEXT_RESUMPTION_DATE', 'NO')) {
            return ['error' => self::MISSING_RESUMPTION];
        }

        return ['data' => $extras];
    }

    // SIGNATURE TO SAVE WITH A HEAD/PRINCIPAL COMMENT, OR AN ERROR MESSAGE
    public static function principalCommentExtras($school)
    {
        $principal = self::principal();
        $signature = self::signatureBase64($school, $principal);

        if ($signature) {
            return ['data' => ['principal_signature' => $signature]];
        }

        if (Utils::isSettingEnabled('ALLOW_RESULT_SIGNATURE', 'NO')) {
            return ['error' => $principal ? self::MISSING_SIGNATURE : self::MISSING_PRINCIPAL];
        }

        return ['data' => []];
    }
}
