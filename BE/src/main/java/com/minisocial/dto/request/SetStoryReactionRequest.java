package com.minisocial.dto.request;

import com.minisocial.entity.StoryReaction;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SetStoryReactionRequest {

    @NotNull(message = "Cảm xúc không hợp lệ")
    private StoryReaction.Type reactionType;
}
