import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static boolean pack(long[] a,int k){if(a.length<k||a.length==0)return false;long sum=0;for(long x:a)sum+=x;if(sum%k!=0)return false;long target=sum/k;Arrays.sort(a);if(a[a.length-1]>target)return false;long[] buckets=new long[k];class DFS{boolean go(int i){if(i<0)return true;Set<Long> seen=new HashSet<>();for(int j=0;j<k;j++){long old=buckets[j];if(!seen.add(old)||old+a[i]>target)continue;buckets[j]+=a[i];if(go(i-1))return true;buckets[j]=old;}return false;}}return new DFS().go(a.length-1);}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
return pack(arr(d.get("values")),(int)num(d.get("k")));
    }
}
