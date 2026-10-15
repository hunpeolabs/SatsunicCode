import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
int n=(int)num(d.get("n"));Map<String,List<String>>memo=new HashMap<>();class Build{List<String>go(int lo,int hi){if(lo>hi)return Arrays.asList("#");String key=lo+":"+hi;if(memo.containsKey(key))return memo.get(key);List<String>out=new ArrayList<>();for(int r=lo;r<=hi;r++)for(String a:go(lo,r-1))for(String b:go(r+1,hi))out.add(r+","+a+","+b);memo.put(key,out);return out;}}return new Build().go(1,n);
    }
}
