"""
Phase 23: LeetCode Problem Test Suite

Validates that the tracing system correctly traces representative
LeetCode problems and produces expected visualization events.
"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.tracer.tracer import Tracer
from app.tracer.java_tracer import trace_java
from app.tracer.dsa_detector import DSADetector
from app.tracer.code_events import ChangeDetector
from app.tracer.event_processor import EventProcessor
from app.tracer.advanced_detector import AdvancedDSADetector


def full_trace(code: str, lang: str = "python", max_steps: int = 500):
    """Run full tracing pipeline and return (steps, viz_events, error)."""
    if lang == "python":
        tracer = Tracer(source_lines=code.splitlines(), max_steps=max_steps)
        steps, code_events, error = tracer.run(code)
    elif lang == "java":
        steps, code_events, error = trace_java(code, max_steps=max_steps)
    else:
        return [], [], f"Unsupported language: {lang}"

    dsa_events = DSADetector().detect(steps)
    advanced_events = AdvancedDSADetector().detect(steps)
    processor = EventProcessor()
    viz_events = processor.process(dsa_events, code_events, advanced_events)
    return steps, viz_events, error


def count_types(viz_events):
    """Count viz event types."""
    counts = {}
    for e in viz_events:
        counts[e.type] = counts.get(e.type, 0) + 1
    return counts


# ═══════════════════════════════════════════════════════════════════════════
# Python Test Cases
# ═══════════════════════════════════════════════════════════════════════════

PYTHON_TESTS = {
    "Bubble Sort": {
        "code": """
def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

result = bubble_sort([5, 3, 8, 1, 9])
""",
        "expect_steps_min": 10,
        "expect_types": ["swap", "compare", "pointer_move"],
    },
    "Two Sum (Two-Pointer)": {
        "code": """
def two_sum(nums, target):
    left = 0
    right = len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target:
            return [left, right]
        elif s < target:
            left = left + 1
        else:
            right = right - 1
    return []

result = two_sum([1, 2, 3, 4, 6, 8, 11], 10)
""",
        "expect_steps_min": 10,
        "expect_types": ["two_pointer"],
    },
    "Sliding Window Max Sum": {
        "code": """
def max_subarray_sum(nums, k):
    left = 0
    right = k - 1
    window_sum = sum(nums[:k])
    max_sum = window_sum
    for right in range(k, len(nums)):
        left = right - k + 1
        window_sum = window_sum + nums[right] - nums[left - 1]
        max_sum = max(max_sum, window_sum)
    return max_sum

result = max_subarray_sum([2, 1, 5, 1, 3, 2], 3)
""",
        "expect_steps_min": 10,
        "expect_types": ["window_move"],
    },
    "Coin Change (DP)": {
        "code": """
def coin_change(coins, amount):
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for i in range(1, amount + 1):
        for c in coins:
            if c <= i:
                dp[i] = min(dp[i], dp[i - c] + 1)
    return dp[amount] if dp[amount] <= amount else -1

result = coin_change([1, 3, 4], 6)
""",
        "expect_steps_min": 10,
        "expect_types": ["dp_update"],
    },
    "Climbing Stairs (DP)": {
        "code": """
def climb_stairs(n):
    dp = [0] * (n + 1)
    dp[0] = 1
    dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]

result = climb_stairs(7)
""",
        "expect_steps_min": 10,
        "expect_types": ["dp_update"],
    },
    "BFS (Graph)": {
        "code": """
from collections import deque

graph = {'A': ['B', 'C'], 'B': ['D'], 'C': ['D', 'E'], 'D': [], 'E': []}
visited = set()
queue = deque(['A'])
visited.add('A')

while queue:
    node = queue.popleft()
    for neighbor in graph[node]:
        if neighbor not in visited:
            visited.add(neighbor)
            queue.append(neighbor)
""",
        "expect_steps_min": 15,
        "expect_types": ["bfs_visit"],
    },
    "Binary Tree Inorder": {
        "code": """
class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

root = TreeNode(4,
    TreeNode(2, TreeNode(1), TreeNode(3)),
    TreeNode(6, TreeNode(5), TreeNode(7))
)

result = []
def inorder(node):
    if node is None:
        return
    inorder(node.left)
    result.append(node.val)
    inorder(node.right)

inorder(root)
""",
        "expect_steps_min": 30,
        "expect_types": ["tree_visit"],
    },
    "Fibonacci (Recursion)": {
        "code": """
def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

result = fib(6)
""",
        "expect_steps_min": 20,
        "expect_types": ["assign"],
    },
    "Reverse Linked List": {
        "code": """
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def reverse_list(head):
    prev = None
    current = head
    while current:
        next_node = current.next
        current.next = prev
        prev = current
        current = next_node
    return prev

head = ListNode(1, ListNode(2, ListNode(3, ListNode(4, ListNode(5)))))
result = reverse_list(head)
""",
        "expect_steps_min": 15,
        "expect_types": ["ll_traverse"],
    },
    "Merge Sort (D&C)": {
        "code": """
def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge(left, right)

def merge(left, right):
    result = []
    i = 0
    j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i = i + 1
        else:
            result.append(right[j])
            j = j + 1
    while i < len(left):
        result.append(left[i])
        i = i + 1
    while j < len(right):
        result.append(right[j])
        j = j + 1
    return result

arr = [38, 27, 43, 3, 9, 82, 10]
sorted_arr = merge_sort(arr)
""",
        "expect_steps_min": 50,
        "expect_types": ["assign"],
    },
    "Quick Sort (D&C)": {
        "code": """
def quick_sort(arr, low, high):
    if low < high:
        pivot_idx = partition(arr, low, high)
        quick_sort(arr, low, pivot_idx - 1)
        quick_sort(arr, pivot_idx + 1, high)

def partition(arr, low, high):
    pivot = arr[high]
    i = low - 1
    for j in range(low, high):
        if arr[j] < pivot:
            i = i + 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i + 1], arr[high] = arr[high], arr[i + 1]
    return i + 1

arr = [10, 7, 8, 9, 1, 5]
quick_sort(arr, 0, len(arr) - 1)
""",
        "expect_steps_min": 30,
        "expect_types": ["swap"],
    },
    "Binary Search (D&C)": {
        "code": """
def binary_search(arr, target):
    left = 0
    right = len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

arr = [1, 3, 5, 7, 9, 11, 13, 15, 17]
idx = binary_search(arr, 11)
""",
        "expect_steps_min": 10,
        "expect_types": ["compare"],
    },
    "Binary Search (Pattern)": {
        "code": """
def binary_search(arr, target):
    left = 0
    right = len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

arr = [1, 3, 5, 7, 9, 11, 13, 15, 17]
idx = binary_search(arr, 11)
""",
        "expect_steps_min": 10,
        "expect_types": ["binary_search"],
    },
    "Subsets (Backtracking)": {
        "code": """
def subsets(nums):
    result = []
    path = []
    def backtrack(start):
        result.append(list(path))
        for i in range(start, len(nums)):
            path.append(nums[i])
            backtrack(i + 1)
            path.pop()
    backtrack(0)
    return result

ans = subsets([1, 2, 3])
""",
        "expect_steps_min": 20,
        "expect_types": ["backtrack_push"],
    },
    "Prefix Sum": {
        "code": """
def range_sum(nums):
    prefix_sum = [0]
    for num in nums:
        prefix_sum.append(prefix_sum[-1] + num)
    return prefix_sum

result = range_sum([1, 2, 3, 4, 5, 6])
""",
        "expect_steps_min": 10,
        "expect_types": ["prefix_sum"],
    },
    "Valid Anagram (HashMap)": {
        "code": """
def is_anagram(s, t):
    count = {}
    for c in s:
        count[c] = count.get(c, 0) + 1
    for c in t:
        count[c] = count.get(c, 0) - 1
    return True

result = is_anagram("anagram", "nagaram")
""",
        "expect_steps_min": 10,
        "expect_types": ["hashmap_update"],
    },
}


# ═══════════════════════════════════════════════════════════════════════════
# Java Test Cases
# ═══════════════════════════════════════════════════════════════════════════

JAVA_TESTS = {
    "Bubble Sort": {
        "code": """import java.util.Arrays;

public class Main {
    static void bubbleSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++) {
            for (int j = 0; j < n - i - 1; j++) {
                if (arr[j] > arr[j + 1]) {
                    int tmp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = tmp;
                }
            }
        }
    }

    public static void main(String[] args) {
        int[] arr = {5, 3, 8, 1, 9};
        bubbleSort(arr);
        System.out.println(Arrays.toString(arr));
    }
}
""",
        "expect_steps_min": 15,
        "expect_types": ["swap"],
    },
    "Two Sum (Two-Pointer)": {
        "code": """import java.util.Arrays;

public class Main {
    static int[] twoSum(int[] nums, int target) {
        int left = 0;
        int right = nums.length - 1;
        while (left < right) {
            int sum = nums[left] + nums[right];
            if (sum == target) {
                return new int[]{left, right};
            } else if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
        return new int[]{};
    }

    public static void main(String[] args) {
        int[] nums = {1, 2, 3, 4, 6, 8, 11};
        int[] result = twoSum(nums, 10);
        System.out.println(Arrays.toString(result));
    }
}
""",
        "expect_steps_min": 10,
        "expect_types": ["two_pointer"],
    },
    "Coin Change (DP)": {
        "code": """public class Main {
    static int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        for (int i = 1; i <= amount; i++) {
            dp[i] = amount + 1;
        }
        dp[0] = 0;
        for (int i = 1; i <= amount; i++) {
            for (int j = 0; j < coins.length; j++) {
                int c = coins[j];
                if (c <= i) {
                    int prev = dp[i - c] + 1;
                    if (prev < dp[i]) {
                        dp[i] = prev;
                    }
                }
            }
        }
        int ans = dp[amount];
        if (ans > amount) ans = -1;
        return ans;
    }

    public static void main(String[] args) {
        int[] coins = {1, 3, 4};
        int result = coinChange(coins, 6);
        System.out.println("Min coins: " + result);
    }
}
""",
        "expect_steps_min": 20,
        "expect_types": ["dp_update"],
    },
    "BFS (Graph with HashMap)": {
        "code": """import java.util.*;

public class Main {
    public static void main(String[] args) {
        Map<String, List<String>> graph = new HashMap<>();
        graph.put("A", Arrays.asList("B", "C"));
        graph.put("B", Arrays.asList("D"));
        graph.put("C", Arrays.asList("D", "E"));
        graph.put("D", Arrays.asList());
        graph.put("E", Arrays.asList());

        Set<String> visited = new HashSet<>();
        Queue<String> queue = new LinkedList<>();
        queue.add("A");
        visited.add("A");

        while (!queue.isEmpty()) {
            String node = queue.poll();
            for (String neighbor : graph.get(node)) {
                if (!visited.contains(neighbor)) {
                    visited.add(neighbor);
                    queue.add(neighbor);
                }
            }
        }
        System.out.println("Visited: " + visited);
    }
}
""",
        "expect_steps_min": 20,
        "expect_types": ["bfs_visit"],
    },
    "Climbing Stairs (DP)": {
        "code": """public class Main {
    public static void main(String[] args) {
        int n = 7;
        int[] dp = new int[n + 1];
        dp[0] = 1;
        dp[1] = 1;
        for (int i = 2; i <= n; i++) {
            dp[i] = dp[i - 1] + dp[i - 2];
        }
        System.out.println("Ways to climb: " + dp[n]);
    }
}
""",
        "expect_steps_min": 10,
        "expect_types": ["dp_update"],
    },
    "Sliding Window Max Sum": {
        "code": """public class Main {
    public static void main(String[] args) {
        int[] nums = {2, 1, 5, 1, 3, 2};
        int k = 3;
        int left = 0;
        int right = k - 1;
        int windowSum = 0;
        for (int j = 0; j < k; j++) {
            windowSum = windowSum + nums[j];
        }
        int maxSum = windowSum;
        for (right = k; right < nums.length; right++) {
            left = right - k + 1;
            windowSum = windowSum + nums[right] - nums[left - 1];
            if (windowSum > maxSum) {
                maxSum = windowSum;
            }
        }
        System.out.println("Max sum: " + maxSum);
    }
}
""",
        "expect_steps_min": 10,
        "expect_types": ["window_move"],
    },
    "Merge Sort (D&C)": {
        "code": """import java.util.Arrays;

public class Main {
    static void mergeSort(int[] arr, int lo, int hi) {
        if (lo < hi) {
            int mid = (lo + hi) / 2;
            mergeSort(arr, lo, mid);
            mergeSort(arr, mid + 1, hi);
            merge(arr, lo, mid, hi);
        }
    }

    static void merge(int[] arr, int lo, int mid, int hi) {
        int n1 = mid - lo + 1;
        int n2 = hi - mid;
        int[] L = new int[n1];
        int[] R = new int[n2];
        int idx = 0;
        while (idx < n1) {
            L[idx] = arr[lo + idx];
            idx++;
        }
        idx = 0;
        while (idx < n2) {
            R[idx] = arr[mid + 1 + idx];
            idx++;
        }
        int i = 0;
        int j = 0;
        int k = lo;
        while (i < n1 && j < n2) {
            if (L[i] <= R[j]) {
                arr[k] = L[i];
                i++;
            } else {
                arr[k] = R[j];
                j++;
            }
            k++;
        }
        while (i < n1) {
            arr[k] = L[i];
            i++;
            k++;
        }
        while (j < n2) {
            arr[k] = R[j];
            j++;
            k++;
        }
    }

    public static void main(String[] args) {
        int[] arr = {38, 27, 43, 3, 9, 82, 10};
        mergeSort(arr, 0, arr.length - 1);
        System.out.println(Arrays.toString(arr));
    }
}
""",
        "expect_steps_min": 50,
        "expect_types": ["assign"],
    },
    "Quick Sort (D&C)": {
        "code": """import java.util.Arrays;

public class Main {
    static void quickSort(int[] arr, int low, int high) {
        if (low < high) {
            int pi = partition(arr, low, high);
            quickSort(arr, low, pi - 1);
            quickSort(arr, pi + 1, high);
        }
    }

    static int partition(int[] arr, int low, int high) {
        int pivot = arr[high];
        int i = low - 1;
        for (int j = low; j < high; j++) {
            if (arr[j] < pivot) {
                i++;
                int tmp = arr[i];
                arr[i] = arr[j];
                arr[j] = tmp;
            }
        }
        int tmp = arr[i + 1];
        arr[i + 1] = arr[high];
        arr[high] = tmp;
        return i + 1;
    }

    public static void main(String[] args) {
        int[] arr = {10, 7, 8, 9, 1, 5};
        quickSort(arr, 0, arr.length - 1);
        System.out.println(Arrays.toString(arr));
    }
}
""",
        "expect_steps_min": 30,
        "expect_types": ["swap"],
    },
    "Binary Search (D&C)": {
        "code": """public class Main {
    static int binarySearch(int[] arr, int target) {
        int left = 0;
        int right = arr.length - 1;
        while (left <= right) {
            int mid = (left + right) / 2;
            if (arr[mid] == target) {
                return mid;
            } else if (arr[mid] < target) {
                left = mid + 1;
            } else {
                right = mid - 1;
            }
        }
        return -1;
    }

    public static void main(String[] args) {
        int[] arr = {1, 3, 5, 7, 9, 11, 13, 15, 17};
        int idx = binarySearch(arr, 11);
        System.out.println("Found at index: " + idx);
    }
}
""",
        "expect_steps_min": 10,
        "expect_types": ["assign"],
    },
}


# ═══════════════════════════════════════════════════════════════════════════
# Test Runner
# ═══════════════════════════════════════════════════════════════════════════

def run_test(name: str, spec: dict, lang: str) -> tuple[bool, str]:
    """Run a single test. Returns (passed, message)."""
    code = spec["code"]
    steps, viz_events, error = full_trace(code, lang)

    if error:
        return False, f"Error: {error}"

    if len(steps) < spec["expect_steps_min"]:
        return False, f"Too few steps: {len(steps)} < {spec['expect_steps_min']}"

    types = count_types(viz_events)
    missing = []
    for expected_type in spec.get("expect_types", []):
        if expected_type not in types:
            missing.append(expected_type)

    if missing:
        return False, f"Missing event types: {missing} (got: {types})"

    type_summary = ", ".join(f"{k}={v}" for k, v in sorted(types.items()))
    return True, f"steps={len(steps)}, events={len(viz_events)} ({type_summary})"


def main():
    print("=" * 70)
    print("  LeetCode Visualization Test Suite")
    print("=" * 70)

    passed = 0
    failed = 0
    errors = []

    # Python tests
    print("\n--- Python Tests ---")
    for name, spec in PYTHON_TESTS.items():
        ok, msg = run_test(name, spec, "python")
        status = "PASS" if ok else "FAIL"
        icon = "+" if ok else "x"
        print(f"  [{icon}] {name:30s} {status}  {msg}")
        if ok:
            passed += 1
        else:
            failed += 1
            errors.append(f"Python/{name}: {msg}")

    # Java tests
    print("\n--- Java Tests ---")
    for name, spec in JAVA_TESTS.items():
        ok, msg = run_test(name, spec, "java")
        status = "PASS" if ok else "FAIL"
        icon = "+" if ok else "x"
        print(f"  [{icon}] {name:30s} {status}  {msg}")
        if ok:
            passed += 1
        else:
            failed += 1
            errors.append(f"Java/{name}: {msg}")

    # Summary
    total = passed + failed
    print(f"\n{'=' * 70}")
    print(f"  Results: {passed}/{total} passed, {failed} failed")
    if errors:
        print(f"\n  Failures:")
        for e in errors:
            print(f"    - {e}")
    print(f"{'=' * 70}")

    return 0 if failed == 0 else 1


if __name__ == "__main__":
    exit(main())
