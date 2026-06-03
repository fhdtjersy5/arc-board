// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Board {
    struct Message {
        address author;
        string text;
        uint256 timestamp;
        uint256 likes;
    }

    Message[] public messages;
    mapping(uint256 => mapping(address => bool)) public liked;

    event Posted(address indexed author, uint256 indexed id, string text, uint256 timestamp);
    event Liked(address indexed liker, uint256 indexed id);

    function post(string calldata text) external {
        require(bytes(text).length > 0 && bytes(text).length <= 280, "1-280 chars");
        messages.push(Message(msg.sender, text, block.timestamp, 0));
        emit Posted(msg.sender, messages.length - 1, text, block.timestamp);
    }

    function like(uint256 id) external {
        require(id < messages.length, "Invalid id");
        require(!liked[id][msg.sender], "Already liked");
        liked[id][msg.sender] = true;
        messages[id].likes += 1;
        emit Liked(msg.sender, id);
    }

    function getMessages(uint256 from, uint256 count) external view returns (Message[] memory) {
        uint256 total = messages.length;
        if (from >= total) return new Message[](0);
        uint256 end = from + count > total ? total : from + count;
        Message[] memory result = new Message[](end - from);
        for (uint256 i = from; i < end; i++) result[i - from] = messages[i];
        return result;
    }

    function totalMessages() external view returns (uint256) { return messages.length; }
}
