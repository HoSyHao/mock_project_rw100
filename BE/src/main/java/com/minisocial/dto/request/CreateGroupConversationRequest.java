package com.minisocial.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class CreateGroupConversationRequest {

    @NotBlank(message = "Tên nhóm không được để trống")
    @Size(max = 100, message = "Tên nhóm tối đa 100 ký tự")
    private String title;

    @NotEmpty(message = "Nhóm cần ít nhất một thành viên khác")
    @Size(max = 50, message = "Nhóm tối đa 50 thành viên được mời")
    private List<Long> memberIds;
}
