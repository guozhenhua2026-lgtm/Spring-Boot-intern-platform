package com.hou.intern.controller;

import com.hou.intern.common.Result;
import com.hou.intern.common.UserContext;
import com.hou.intern.entity.ResumeEdu;
import com.hou.intern.entity.ResumeExp;
import com.hou.intern.entity.StudentProfile;
import com.hou.intern.service.ProfileService;
import com.hou.intern.service.ResumeParseService;
import com.hou.intern.vo.ProfileVO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;
    private final ResumeParseService resumeParseService;

    @GetMapping
    public Result<ProfileVO> get() {
        return Result.ok(profileService.get(UserContext.userId()));
    }

    /**
     * 识别简历：上传一份简历文件，返回识别出来的字段草稿。
     * <p>
     * 只做识别不落库，前端拿去做预览，用户点确认后才走正常的保存接口。
     */
    @PostMapping("/resume/parse")
    public Result<ResumeParseService.Parsed> parseResume(@RequestParam("file") MultipartFile file) {
        return Result.ok(resumeParseService.parse(file));
    }

    @PutMapping
    public Result<Void> save(@RequestBody StudentProfile profile) {
        profileService.saveProfile(UserContext.userId(), profile);
        return Result.ok();
    }

    @PutMapping("/skills")
    public Result<Void> saveSkills(@RequestBody SkillsRequest body) {
        profileService.saveSkills(UserContext.userId(), body.tagIds());
        return Result.ok();
    }

    public record SkillsRequest(List<Long> tagIds) {}

    public record ImportRequest(StudentProfile profile, List<Long> tagIds, List<ResumeEdu> edus, List<ResumeExp> exps) {}

    @PostMapping("/resume/import")
    public Result<Void> importResume(@RequestBody ImportRequest draft) {
        profileService.importResume(UserContext.userId(), draft.profile(), draft.tagIds(), draft.edus(), draft.exps());
        return Result.ok();
    }

    @PostMapping("/edu")
    public Result<Void> saveEdu(@RequestBody ResumeEdu edu) {
        profileService.saveEdu(UserContext.userId(), edu);
        return Result.ok();
    }

    @DeleteMapping("/edu/{id}")
    public Result<Void> deleteEdu(@PathVariable Long id) {
        profileService.deleteEdu(UserContext.userId(), id);
        return Result.ok();
    }

    @PostMapping("/exp")
    public Result<Void> saveExp(@RequestBody ResumeExp exp) {
        profileService.saveExp(UserContext.userId(), exp);
        return Result.ok();
    }

    @DeleteMapping("/exp/{id}")
    public Result<Void> deleteExp(@PathVariable Long id) {
        profileService.deleteExp(UserContext.userId(), id);
        return Result.ok();
    }
}
