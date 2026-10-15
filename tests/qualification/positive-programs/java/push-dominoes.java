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
char[]a=("L"+str(d.get("dominoes"))+"R").toCharArray();int left=0;for(int right=1;right<a.length;right++){if(a[right]=='.')continue;if(a[left]==a[right])for(int i=left+1;i<right;i++)a[i]=a[left];else if(a[left]=='R'&&a[right]=='L')for(int i=left+1,j=right-1;i<j;i++,j--){a[i]='R';a[j]='L';}left=right;}return new String(a,1,a.length-2);
    }
}
